import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { BookingHold, BookingResource, PaymentAttempt, PaymentEventKind, Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { FakeProvider, fixtureDeposit } from '../payments/fake';
import { paymentMethods, type PaymentEvidence, type PaymentProvider } from '../payments/provider';
import { persistedFakeStore } from '../payments/prisma-store';
import { expireHolds, hasCapacity, lockResource, lockResources, selectSlot } from './inventory';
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

// IDs in this context come from a verified visit, account session or guest grant.
export type QuoteCheckoutAccess = {
  quoteId: string;
  guestId?: string | null;
  accountId?: string | null;
  grantQuoteId?: string | null;
  grantHoldId?: string | null;
};
type HoldAccess = string | QuoteCheckoutAccess;

export async function lockQuote(tx: Prisma.TransactionClient, id: string) {
  if (!idInput.safeParse(id).success) throw new BookingError('not_found');
  const [row] = await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "Quote" WHERE "id" = ${id}::uuid FOR UPDATE`;
  if (!row) throw new BookingError('not_found');
}

export const unresolvedPayment: Prisma.PaymentAttemptWhereInput = { OR: [
  { state: 'pending' },
  { events: { some: { kind: { in: [
    'late_settlement', 'duplicate_settlement', 'capacity_conflict', 'evidence_mismatch',
  ] } } } },
] };

type LockedHold = {
  tx: Prisma.TransactionClient;
  hold: BookingHold;
  resource: BookingResource;
  resources: BookingResource[];
  now: Date;
  quoteId: string | null;
};

const claimInput = z.strictObject({
  windowId: idInput,
  startsAt: z.date(),
  occupiedUntil: z.date(),
  units: z.number().int().positive().max(1000),
  priceXof: z.number().int().min(0).max(2_147_483_647),
});
// Server-computed only. Domain modules derive every value from fixtures or a quote snapshot.
const claimsInput = z.strictObject({
  variantId: idInput,
  requestKey,
  claims: z.array(claimInput).min(1).max(60),
  totalXof: z.number().int().positive().max(2_147_483_647),
  details: z.json(),
  quoteRevisionId: idInput.optional(),
});
export type ClaimsRequest = z.input<typeof claimsInput>;
const sameClaims = (a: { windowId: string; startsAt: Date; occupiedUntil: Date; units: number }[],
  b: { windowId: string; startsAt: Date; occupiedUntil: Date; units: number }[]) => {
  const key = (c: typeof a[number]) => [c.windowId, +c.startsAt, +c.occupiedUntil, c.units].join('/');
  return a.length === b.length && a.map(key).sort().join() === b.map(key).sort().join();
};

// Every interval of a hold must still fit. Resources are already locked by the caller.
export async function holdFits(tx: Prisma.TransactionClient, hold: BookingHold, now: Date, resources: BookingResource[]) {
  if (!hold.multi) {
    const window = await tx.availabilityWindow.findUniqueOrThrow({ where: { id: hold.windowId } });
    const resource = resources.find(item => item.id === window.resourceId) ?? await lockResource(tx, window.resourceId);
    return hasCapacity(tx, resource, hold, now, hold.id);
  }
  const claims = await tx.bookingClaim.findMany({ where: { holdId: hold.id }, include: { window: true } });
  for (const claim of claims) {
    const resource = resources.find(item => item.id === claim.window.resourceId);
    if (!resource) throw new Error('Claim resource was not locked.');
    if (!await hasCapacity(tx, resource, claim, now, hold.id)) return false;
  }
  return true;
}

// Called inside the confirming transaction. Package credits exist only after verified settlement.
async function afterConfirmed(tx: Prisma.TransactionClient, hold: BookingHold, now: Date) {
  const variant = await tx.bookingVariant.findUniqueOrThrow({ where: { id: hold.variantId } });
  if (variant.priceBasis !== 'package' || !variant.sessions || !variant.validityDays) return;
  const details = (hold.details ?? {}) as { discipline?: string };
  const entitlement = await tx.lessonEntitlement.create({ data: {
    sourceHoldId: hold.id, guestId: hold.guestId, accountId: hold.accountId,
    discipline: details.discipline ?? 'piano', credits: variant.sessions,
    validUntil: new Date(+now + variant.validityDays * 86_400_000), createdAt: now,
  } });
  const claims = await tx.bookingClaim.findMany({ where: { holdId: hold.id }, orderBy: { startsAt: 'asc' } });
  await tx.creditUse.createMany({ data: claims.map((claim, i) => ({
    entitlementId: entitlement.id, claimId: claim.id, requestKey: 'purchase-' + i,
    reference: 'CP-COURS-' + randomUUID().slice(0, 8).toUpperCase(), createdAt: now,
  })) });
}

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

  get clockNow() {
    return this.clock();
  }

  async guestId(tx: Prisma.TransactionClient, token: string) {
    return guestFor(tx, token);
  }

  async createGuest() {
    const token = randomBytes(32).toString('hex');
    await this.db.bookingGuest.create({ data: { tokenHash: hashToken(token) } });
    return token;
  }

  async hold(token: string, input: unknown, edit?: { currentHoldId?: string; details?: Prisma.InputJsonValue }) {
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
        holdMinutes: this.policy.holdMinutes, policyVersion: this.policy.version, details: edit?.details,
      } });
    }, { isolationLevel: 'ReadCommitted' });
  }

  // One transaction claims every interval or none. A failed claim rolls back all rows.
  async holdClaims(token: string, input: ClaimsRequest, edit?: { currentHoldId?: string }) {
    return this.db.$transaction(tx => this.claimWithin(tx, token, input, edit), { isolationLevel: 'ReadCommitted' });
  }

  // Exposed for callers that must hold another lock first, such as a quote row.
  async claimWithin(tx: Prisma.TransactionClient, token: string, input: ClaimsRequest, edit?: { currentHoldId?: string }) {
    const request = parseInput(claimsInput, input);
    {
      const guestId = await guestFor(tx, token);
      await tx.$queryRaw`SELECT "id" FROM "BookingGuest" WHERE "id" = ${guestId}::uuid FOR UPDATE`;
      const windows = await tx.availabilityWindow.findMany({ where: { id: { in: request.claims.map(c => c.windowId) } } });
      if (new Set(request.claims.map(c => c.windowId)).size !== windows.length) throw new BookingError('not_found');
      const variant = await tx.bookingVariant.findUnique({
        where: { id: request.variantId }, include: { service: { select: { kind: true } } },
      });
      if (!variant) throw new BookingError('not_found');
      const current = edit?.currentHoldId ? parseInput(idInput, edit.currentHoldId) : undefined;
      const currentRow = current ? await tx.bookingHold.findFirst({
        where: { id: current, guestId }, include: { claims: { include: { window: true } }, window: true },
      }) : null;
      if (current && !currentRow) throw new BookingError('hold_inactive');
      const resources = await lockResources(tx, [
        ...windows.map(w => w.resourceId),
        ...(currentRow ? [currentRow.window.resourceId, ...currentRow.claims.map(c => c.window.resourceId)] : []),
      ]);
      const now = this.clock();
      for (const resource of resources) await expireHolds(tx, resource.id, now);

      const previous = await tx.bookingHold.findUnique({
        where: { guestId_requestKey: { guestId, requestKey: request.requestKey } }, include: { claims: true },
      });
      if (previous) {
        if (previous.variantId !== request.variantId || !sameClaims(previous.claims, request.claims)) {
          throw new BookingError('conflicting_request');
        }
        return previous;
      }
      for (const claim of request.claims) {
        const window = windows.find(w => w.id === claim.windowId)!;
        const resource = resources.find(r => r.id === window.resourceId)!;
        if (claim.startsAt <= now || claim.startsAt < window.startsAt || claim.occupiedUntil > window.endsAt ||
            claim.occupiedUntil <= claim.startsAt || claim.units > resource.capacity ||
            (variant.priceBasis !== 'quoted' && variant.resourceKind !== resource.kind)) {
          throw new BookingError('unavailable');
        }
      }
      if (currentRow) {
        const active = await tx.bookingHold.findUniqueOrThrow({ where: { id: currentRow.id } });
        if (active.state !== 'held' && active.state !== 'retryable') throw new BookingError('hold_inactive');
        if (await tx.paymentAttempt.findFirst({ where: {
          holdId: active.id, OR: [{ state: { in: ['pending', 'settled'] } }, { events: { some: { kind: 'evidence_mismatch' } } }],
        } })) throw new BookingError('payment_unresolved');
        await tx.bookingHold.update({ where: { id: active.id }, data: { state: 'released' } });
      }
      const depositXof = fixtureDeposit(request.totalXof, this.policy.depositPercent);
      const ordered = [...request.claims].sort((a, b) => +a.startsAt - +b.startsAt);
      const first = ordered[0]!;
      const end = new Date(Math.max(...ordered.map(c => +c.occupiedUntil)));
      const hold = await tx.bookingHold.create({ data: {
        guestId, windowId: first.windowId, variantId: variant.id, requestKey: request.requestKey,
        requestedAt: now, expiresAt: new Date(Math.min(+first.startsAt, +now + this.policy.holdMinutes * 60_000)),
        startsAt: first.startsAt, serviceEndsAt: end, occupiedUntil: end, units: first.units,
        totalXof: request.totalXof, depositXof, balanceXof: request.totalXof - depositXof,
        currency: this.policy.currency, depositPercent: this.policy.depositPercent, rounding: this.policy.rounding,
        holdMinutes: this.policy.holdMinutes, policyVersion: this.policy.version, multi: true,
        details: request.details as Prisma.InputJsonValue, quoteRevisionId: request.quoteRevisionId,
        contactHash: currentRow?.contactHash, accountId: currentRow?.accountId,
      } });
      await tx.bookingClaim.createMany({ data: ordered.map(claim => ({ ...claim, holdId: hold.id })) });
      // Rows are visible to this transaction, so the peak includes this request's own claims.
      for (const claim of ordered) {
        const resource = resources.find(r => r.id === windows.find(w => w.id === claim.windowId)!.resourceId)!;
        if (!await hasCapacity(tx, resource, { ...claim, units: 0 }, now)) throw new BookingError('unavailable');
      }
      return hold;
    }
  }

  async read(token: HoldAccess, holdId: string) {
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

  async startPayment(token: HoldAccess, holdId: string, input: unknown) {
    const request = parseInput(paymentInput, input);
    return this.withHold(token, holdId, async context => {
      const { tx, hold, resource, now } = context;
      const previous = await tx.paymentAttempt.findUnique({
        where: { holdId_requestKey: { holdId: hold.id, requestKey: request.requestKey } },
      });
      if (previous) {
        if (request.method !== previous.method) throw new BookingError('conflicting_request');
        return previous;
      }
      if (hold.state !== 'held' && hold.state !== 'retryable') throw new BookingError('hold_inactive');
      const obligation: Prisma.BookingHoldWhereInput = context.quoteId
        ? { quoteRevision: { quoteId: context.quoteId } }
        : { guestId: hold.guestId, variantId: hold.variantId, startsAt: hold.startsAt,
          window: { resourceId: resource.id } };
      const unresolved = await tx.paymentAttempt.findFirst({ where: { OR: [
        { holdId: hold.id, state: 'settled' },
        { ...unresolvedPayment, hold: obligation },
        // A completed deposit closes the quote even if it is later reissued.
        ...(context.quoteId ? [{ state: 'settled' as const, hold: obligation }] : []),
      ] } });
      if (unresolved) {
        throw new BookingError('payment_unresolved');
      }
      if (!await holdFits(tx, hold, now, context.resources)) throw new BookingError('unavailable');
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
  async refreshPayment(token: HoldAccess, holdId: string, attemptId: string) {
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
        for (const locked of context.resources) await expireHolds(tx, locked.id, verifiedAt);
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

  private async settle({ tx, hold, resources, now }: LockedHold, attempt: PaymentAttempt, evidence: PaymentEvidence, conflict: boolean) {
    const existing = await tx.booking.findUnique({ where: { holdId: hold.id } });
    let outcome: PaymentEventKind;
    if (existing) outcome = 'duplicate_settlement';
    else if (conflict) outcome = 'evidence_mismatch';
    else if (attempt.state !== 'pending' || hold.state !== 'held') outcome = 'late_settlement';
    else if (!await holdFits(tx, hold, now, resources)) {
      await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'released' } });
      outcome = 'capacity_conflict';
    } else {
      await tx.booking.create({ data: {
        holdId: hold.id, paymentAttemptId: attempt.id,
        reference: 'CP-DEMO-' + randomUUID().toUpperCase(), confirmedAt: now,
      } });
      await tx.bookingHold.update({ where: { id: hold.id }, data: { state: 'confirmed' } });
      await afterConfirmed(tx, hold, now);
      outcome = 'confirmed';
    }
    await recordEvent(tx, attempt.id, outcome, now, evidence);
    return tx.paymentAttempt.update({ where: { id: attempt.id }, data: { state: 'settled' } });
  }

  private withHold<T>(token: HoldAccess, id: string, operation: (context: LockedHold) => Promise<T>) {
    return this.db.$transaction(async tx => {
      if (!idInput.safeParse(id).success) throw new BookingError('not_found');
      let scope: Prisma.BookingHoldWhereInput;
      if (typeof token === 'string') {
        scope = { guestId: await guestFor(tx, token) };
      } else {
        const owners: Prisma.BookingHoldWhereInput[] = [];
        if (token.guestId) owners.push({ quoteRevision: { quote: { guestId: token.guestId } } });
        if (token.accountId) owners.push({ accountId: token.accountId },
          { quoteRevision: { quote: { accountId: token.accountId } } });
        if (token.grantQuoteId === token.quoteId || token.grantHoldId === id) owners.push({ id });
        scope = { quoteRevision: { quoteId: token.quoteId }, OR: owners };
      }
      const claim = await tx.bookingHold.findFirst({
        where: { id, ...scope }, select: {
          window: { select: { resourceId: true } },
          claims: { select: { window: { select: { resourceId: true } } } },
          quoteRevision: { select: { quoteId: true } },
        },
      });
      if (!claim) throw new BookingError('not_found');
      // Accepting, revising and paying all take the quote lock before resources.
      const quoteId = claim.quoteRevision?.quoteId ?? null;
      if (quoteId) await lockQuote(tx, quoteId);
      const resources = await lockResources(tx, [claim.window.resourceId, ...claim.claims.map(item => item.window.resourceId)]);
      const resource = resources.find(item => item.id === claim.window.resourceId)!;
      const now = this.clock();
      for (const locked of resources) await expireHolds(tx, locked.id, now);
      const hold = await tx.bookingHold.findUniqueOrThrow({ where: { id } });
      return operation({ tx, hold, resource, resources, now, quoteId });
    }, { isolationLevel: 'ReadCommitted' });
  }
}
