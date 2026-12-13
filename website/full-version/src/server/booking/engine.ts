import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { BookingHold, BookingResource, PaymentAttempt, PaymentEventKind, Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { FakeProvider, fixtureDeposit } from '../payments/fake';
import { paymentMethods, type PaymentEvidence, type PaymentProvider } from '../payments/provider';
import { persistedFakeStore } from '../payments/prisma-store';
import { expireHolds, hasCapacity, lockResource, selectSlot } from './inventory';
import { BookingError, bookingPolicySchema, fixtureBookingPolicy, parseInput, type BookingPolicy } from './policy';

const tokenInput = z.string().regex(/^[a-f0-9]{64}$/);
const idInput = z.uuid();
const requestKey = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const holdInput = z.strictObject({
  windowId: idInput,
  variantId: idInput,
  startsAt: z.date(),
  quantity: z.number().int().positive().max(2_147_483_647),
  requestKey,
});
const paymentInput = z.strictObject({ method: z.enum(paymentMethods), requestKey });
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
const providerAttemptId = (id: string) => 'demo-' + id;

type LockedHold = {
  tx: Prisma.TransactionClient;
  hold: BookingHold;
  resource: BookingResource;
  now: Date;
};

async function guestFor(tx: Prisma.TransactionClient, token: string) {
  if (!tokenInput.safeParse(token).success) throw new BookingError('not_found');
  const guest = await tx.bookingGuest.findUnique({ where: { tokenHash: hashToken(token) }, select: { id: true } });
  if (!guest) throw new BookingError('not_found');
  return guest.id;
}

async function recordEvent(tx: Prisma.TransactionClient, attemptId: string, kind: PaymentEventKind,
  observedAt: Date, response?: PaymentEvidence) {
  const evidence = response ? {
    attemptId: response.attemptId.slice(0, 128),
    transactionId: response.transactionId.slice(0, 128),
    method: response.method,
    amountXof: response.amountXof,
    currency: response.currency.slice(0, 12),
    status: response.status,
  } : undefined;
  await tx.paymentEvent.createMany({ data: { attemptId, kind, observedAt, evidence }, skipDuplicates: true });
}

function matches(attempt: PaymentAttempt, response: PaymentEvidence) {
  return response.attemptId === providerAttemptId(attempt.id) &&
    response.transactionId === attempt.providerReference && response.amountXof === attempt.expectedXof &&
    response.currency === attempt.currency && response.method === attempt.method;
}

export class BookingEngine {
  private readonly policy: BookingPolicy;

  constructor(
    private readonly db: PrismaClient,
    private readonly clock: () => Date = () => new Date(),
    policy: BookingPolicy = fixtureBookingPolicy,
    private readonly provider: (tx: Prisma.TransactionClient) => PaymentProvider =
      tx => new FakeProvider(persistedFakeStore(tx)),
  ) {
    this.policy = bookingPolicySchema.parse(policy);
  }

  async createGuest() {
    const token = randomBytes(32).toString('hex');
    await this.db.bookingGuest.create({ data: { tokenHash: hashToken(token) } });
    return token;
  }

  async hold(token: string, input: unknown, edit?: { currentHoldId?: string }) {
    const request = parseInput(holdInput, input);
    return this.db.$transaction(async tx => {
      const guestId = await guestFor(tx, token);
      // Serialize retries using the same guest key, including requests for different resources.
      await tx.$queryRaw`SELECT "id" FROM "BookingGuest" WHERE "id" = ${guestId}::uuid FOR UPDATE`;
      const window = await tx.availabilityWindow.findUnique({ where: { id: request.windowId } });
      if (!window) throw new BookingError('not_found');
      const resource = await lockResource(tx, window.resourceId);
      const now = this.clock();
      await expireHolds(tx, resource.id, now);

      const previous = await tx.bookingHold.findUnique({ where: { guestId_requestKey: { guestId, requestKey: request.requestKey } } });
      if (previous) {
        if (previous.windowId !== request.windowId || previous.variantId !== request.variantId ||
            previous.startsAt.getTime() !== request.startsAt.getTime() || previous.units !== request.quantity) {
          throw new BookingError('conflicting_request');
        }
        if (edit && previous.state !== 'held' && previous.state !== 'retryable') throw new BookingError('hold_inactive');
        return previous;
      }

      const variant = await tx.bookingVariant.findUnique({
        where: { id: request.variantId }, include: { service: { select: { kind: true } } },
      });
      if (!variant) throw new BookingError('not_found');
      const slot = selectSlot(resource, window, variant, request.startsAt, request.quantity, now);
      // An edited checkout is compare-and-swap under the same guest + resource
      // locks as allocation. Any failure rolls back the release as well.
      if (edit) {
        if (edit.currentHoldId !== undefined) parseInput(idInput, edit.currentHoldId);
        const current = await tx.bookingHold.findFirst({
          where: {
            id: edit.currentHoldId, guestId, variant: { service: { kind: variant.service.kind } },
            window: { resourceId: resource.id },
            state: { in: ['held', 'retryable'] },
          },
        });
        if (edit.currentHoldId && !current) throw new BookingError('hold_inactive');
        if (current) {
          if (current.windowId === window.id && current.variantId === variant.id &&
              +current.startsAt === +slot.startsAt && current.units === slot.units) return current;
          if (!edit.currentHoldId) throw new BookingError('conflicting_request');
          if (await tx.paymentAttempt.findFirst({ where: {
            holdId: current.id, OR: [
              { state: { in: ['pending', 'settled'] } },
              { events: { some: { kind: 'evidence_mismatch' } } },
            ],
          } })) throw new BookingError('payment_unresolved');
          await tx.bookingHold.update({ where: { id: current.id }, data: { state: 'released' } });
        }
      }
      if (!await hasCapacity(tx, resource, slot, now)) throw new BookingError('unavailable');

      const totalXof = variant.priceXof * slot.units;
      if (!Number.isSafeInteger(totalXof) || totalXof > 2_147_483_647) throw new BookingError('invalid_request');
      const depositXof = fixtureDeposit(totalXof, this.policy.depositPercent);
      if (!depositXof) throw new BookingError('invalid_payment');
      const expiresAt = new Date(Math.min(slot.startsAt.getTime(), now.getTime() + this.policy.holdMinutes * 60_000));
      return tx.bookingHold.create({ data: {
        ...slot, guestId, windowId: window.id, variantId: variant.id, requestKey: request.requestKey,
        requestedAt: now, expiresAt, totalXof, depositXof, balanceXof: totalXof - depositXof,
        currency: this.policy.currency, depositPercent: this.policy.depositPercent, rounding: this.policy.rounding,
        holdMinutes: this.policy.holdMinutes, policyVersion: this.policy.version,
      } });
    }, { isolationLevel: 'ReadCommitted' });
  }

  async read(token: string, holdId: string) {
    return this.withHold(token, holdId, async ({ tx, hold }) => {
      const booking = await tx.booking.findUnique({ where: { holdId: hold.id } });
      const attempts = await tx.paymentAttempt.findMany({ where: { holdId: hold.id }, include: { events: { select: { kind: true } } }, orderBy: { createdAt: 'asc' } });
      return { hold, booking, attempts };
    });
  }

  async release(token: string, holdId: string) {
    return this.withHold(token, holdId, async ({ tx, hold }) => {
      if (hold.state === 'confirmed') throw new BookingError('hold_inactive');
      if (hold.state !== 'held' && hold.state !== 'retryable') return hold;
      return tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'released' } });
    });
  }

  async startPayment(token: string, holdId: string, input: unknown) {
    const request = parseInput(paymentInput, input);
    return this.withHold(token, holdId, async ({ tx, hold, resource, now }) => {
      const previous = await tx.paymentAttempt.findUnique({
        where: { holdId_requestKey: { holdId: hold.id, requestKey: request.requestKey } },
      });
      if (previous) {
        if (request.method !== previous.method) throw new BookingError('conflicting_request');
        return previous;
      }
      if (hold.state !== 'held' && hold.state !== 'retryable') throw new BookingError('hold_inactive');
      const unresolved = await tx.paymentAttempt.findFirst({ where: { OR: [
        { holdId: hold.id, state: 'settled' },
        {
          // A settled payment can still need reconciliation after the hold expires.
          // A normally confirmed booking carries no exception and stays independent.
          OR: [
            { state: 'pending' },
            { events: { some: { kind: { in: [
              'late_settlement', 'duplicate_settlement', 'capacity_conflict', 'evidence_mismatch',
            ] } } } },
          ],
          hold: {
            guestId: hold.guestId, variantId: hold.variantId, startsAt: hold.startsAt,
            window: { resourceId: resource.id },
          },
        },
      ] } });
      if (unresolved) {
        throw new BookingError('payment_unresolved');
      }
      if (!await hasCapacity(tx, resource, hold, now, hold.id)) throw new BookingError('unavailable');
      if (hold.state === 'retryable') {
        await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'held' } });
      }

      const id = randomUUID();
      const evidence = await this.provider(tx).create({
        attemptId: providerAttemptId(id), method: request.method, amountXof: hold.depositXof, currency: this.policy.currency,
      });
      if (evidence.status !== 'pending' || evidence.attemptId !== providerAttemptId(id) ||
          evidence.amountXof !== hold.depositXof || evidence.currency !== hold.currency ||
          evidence.method !== request.method || !evidence.transactionId || evidence.transactionId.length > 128) {
        throw new BookingError('invalid_payment');
      }
      const attempt = await tx.paymentAttempt.create({ data: {
        id, holdId: hold.id, requestKey: request.requestKey, method: request.method,
        expectedXof: hold.depositXof, currency: hold.currency, providerReference: evidence.transactionId, createdAt: now,
      } });
      await recordEvent(tx, id, 'opened', now);
      return attempt;
    });
  }

  // A return page, timer or notification can request a refresh. Evidence is looked up
  // on the server using the stored provider reference and the caller's verified hold.
  async refreshPayment(token: string, holdId: string, attemptId: string) {
    return this.withHold(token, holdId, async context => {
      const { tx, hold, now } = context;
      if (!idInput.safeParse(attemptId).success) throw new BookingError('not_found');
      const attempt = await tx.paymentAttempt.findFirst({ where: { id: attemptId, holdId: hold.id } });
      if (!attempt) throw new BookingError('not_found');
      if (attempt.state === 'settled') return attempt;

      let evidence: PaymentEvidence;
      try {
        evidence = await this.provider(tx).verify(attempt.providerReference);
      } catch {
        await recordEvent(tx, attempt.id, 'verification_unavailable', now);
        return attempt;
      }
      if (!matches(attempt, evidence)) {
        await recordEvent(tx, attempt.id, 'evidence_mismatch', now, evidence);
        return attempt;
      }
      const conflict = await tx.paymentEvent.findUnique({ where: { attemptId_kind: { attemptId, kind: 'evidence_mismatch' } } });
      if (evidence.status === 'settled') {
        const verifiedAt = this.clock();
        await expireHolds(tx, context.resource.id, verifiedAt);
        const current = await tx.bookingHold.findUniqueOrThrow({ where: { id: hold.id } });
        return this.settle({ ...context, hold: current, now: verifiedAt }, attempt, evidence, Boolean(conflict));
      }
      if (conflict || evidence.status === 'pending' || attempt.state !== 'pending') return attempt;

      const status = evidence.status;
      if (hold.state === 'held') await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'retryable' } });
      await recordEvent(tx, attempt.id, status, now, evidence);
      return tx.paymentAttempt.update({ where: { id: attempt.id }, data: { state: status } });
    });
  }

  private async settle({ tx, hold, resource, now }: LockedHold, attempt: PaymentAttempt, evidence: PaymentEvidence, conflict: boolean) {
    const existing = await tx.booking.findUnique({ where: { holdId: hold.id } });
    let outcome: PaymentEventKind;
    if (existing) outcome = 'duplicate_settlement';
    else if (conflict) outcome = 'evidence_mismatch';
    else if (attempt.state !== 'pending' || hold.state !== 'held') outcome = 'late_settlement';
    else if (!await hasCapacity(tx, resource, hold, now, hold.id)) {
      await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'released' } });
      outcome = 'capacity_conflict';
    } else {
      await tx.booking.create({ data: {
        holdId: hold.id, paymentAttemptId: attempt.id,
        reference: 'CP-DEMO-' + randomUUID().toUpperCase(), confirmedAt: now,
      } });
      await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'confirmed' } });
      outcome = 'confirmed';
    }
    await recordEvent(tx, attempt.id, outcome, now, evidence);
    return tx.paymentAttempt.update({ where: { id: attempt.id }, data: { state: 'settled' } });
  }

  private withHold<T>(token: string, id: string, operation: (context: LockedHold) => Promise<T>) {
    return this.db.$transaction(async tx => {
      if (!idInput.safeParse(id).success) throw new BookingError('not_found');
      const guestId = await guestFor(tx, token);
      const claim = await tx.bookingHold.findFirst({
        where: { id, guestId }, select: { window: { select: { resourceId: true } } },
      });
      if (!claim) throw new BookingError('not_found');
      const resource = await lockResource(tx, claim.window.resourceId);
      const now = this.clock();
      await expireHolds(tx, resource.id, now);
      const hold = await tx.bookingHold.findUniqueOrThrow({ where: { id } });
      return operation({ tx, hold, resource, now });
    }, { isolationLevel: 'ReadCommitted' });
  }
}
