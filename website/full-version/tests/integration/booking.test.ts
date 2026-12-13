import { randomUUID } from 'node:crypto';
import { PrismaClient, type SimulatedPayment } from '@prisma/client';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { fixtureArrival, seedBookingFixtures } from '../../prisma/seed';
import { BookingEngine } from '../../src/server/booking/engine';
import { FakeProvider } from '../../src/server/payments/fake';
import { paymentMethods } from '../../src/server/payments/provider';
import { persistedFakeStore } from '../../src/server/payments/prisma-store';

const db = new PrismaClient();
const peer = new PrismaClient();
const clockStart = new Date('2030-06-15T14:00:00.000Z');
let now: Date;
const clock = () => now;
const engine = new BookingEngine(db, clock);
const competitor = new BookingEngine(peer, clock);
let seed: Awaited<ReturnType<typeof seedBookingFixtures>>;

beforeEach(async () => {
  now = clockStart;
  seed = await seedBookingFixtures(db, 'test-' + randomUUID());
});
afterAll(async () => {
  await Promise.all([db.$disconnect(), peer.$disconnect()]);
});

function diningInput(quantity = 2) {
  return { windowId: seed.seating.id, variantId: seed.diningPrice.id, startsAt: new Date(fixtureArrival), quantity, requestKey: randomUUID() };
}

async function changeEvidence(attemptId: string, data: Partial<Pick<SimulatedPayment, 'status' | 'amountXof' | 'currency' | 'method'>>) {
  return db.simulatedPayment.update({ where: { attemptId: 'demo-' + attemptId }, data });
}

async function events(attemptId: string) {
  return db.paymentEvent.findMany({ where: { attemptId }, orderBy: { observedAt: 'asc' } });
}

describe('transactional allocation', () => {
  it('serializes independent claims on the final restaurant covers and replays a hold request once', async () => {
    const guests = await Promise.all([engine.createGuest(), competitor.createGuest(), engine.createGuest()]);
    const first = await engine.hold(guests[0]!, diningInput());
    expect(first.totalXof).toBe(12500);
    const results = await Promise.allSettled([
      engine.hold(guests[1]!, diningInput()),
      competitor.hold(guests[2]!, diningInput()),
    ]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected')).toEqual([
      expect.objectContaining({ reason: expect.objectContaining({ code: 'unavailable' }) }),
    ]);
    expect(await db.bookingHold.aggregate({ where: { windowId: seed.seating.id }, _sum: { units: true } }))
      .toEqual({ _sum: { units: 4 } });
    await expect(engine.hold(guests[0]!, { ...diningInput(), requestKey: first.requestKey })).resolves.toEqual(first);
    await expect(engine.hold(guests[0]!, { ...diningInput(1), requestKey: first.requestKey })).rejects.toMatchObject({ code: 'conflicting_request' });
  });

  it('protects the beauty buffer across overlapping windows and allows the next adjacent appointment', async () => {
    const overlapping = await db.availabilityWindow.create({ data: {
      resourceId: seed.station.id, startsAt: new Date('2030-06-15T16:30:00Z'), endsAt: seed.shift.endsAt,
    } });
    const booking = { ...diningInput(1), windowId: seed.shift.id, variantId: seed.beautyPrice.id };
    const guest = await engine.createGuest();
    const other = await competitor.createGuest();
    const results = await Promise.allSettled([
      engine.hold(guest, booking),
      competitor.hold(other, { ...booking, windowId: overlapping.id, startsAt: new Date('2030-06-15T19:00:00Z') }),
    ]);
    expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter(result => result.status === 'rejected')).toEqual([
      expect.objectContaining({ reason: expect.objectContaining({ code: 'unavailable' }) }),
    ]);
    const [winner] = await db.bookingHold.findMany({ where: { window: { resourceId: seed.station.id } } });
    expect(winner!.occupiedUntil.getTime() - winner!.serviceEndsAt.getTime()).toBe(15 * 60_000);
    const adjacent = await engine.hold(await engine.createGuest(), {
      ...booking, startsAt: winner!.occupiedUntil, requestKey: randomUUID(),
    });
    expect(adjacent.startsAt).toEqual(winner!.occupiedUntil);
  });

  it('releases cancelled holds and expires them at the exact boundary after a reconnect', async () => {
    const token = await engine.createGuest();
    const unused = await engine.hold(token, diningInput(4));
    await engine.release(token, unused.id);
    const holding = await competitor.hold(await competitor.createGuest(), diningInput(4));
    now = holding.expiresAt;
    const replacement = await engine.hold(token, diningInput(4));
    expect(replacement.state).toBe('held');
    expect(await db.bookingHold.findUnique({ where: { id: holding.id } })).toMatchObject({ state: 'expired' });
    expect(await engine.read(token, unused.id)).toMatchObject({ hold: { state: 'released' } });
  });

  it('protects the immutable price and policy snapshots at the database boundary', async () => {
    const owner = await engine.createGuest();
    const hold = await engine.hold(owner, diningInput());
    await expect(db.bookingHold.update({
      where: { id: hold.id }, data: { depositXof: 1, balanceXof: 12499 },
    })).rejects.toThrow('Booking hold snapshot is immutable');
    expect((await engine.read(owner, hold.id)).hold).toEqual(hold);
  });
});

describe('simulated payment and confirmation', () => {
  it.each(paymentMethods)('%s persists pending evidence and confirms only once when the provider settles', async method => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    await db.bookingVariant.update({ where: { id: seed.diningPrice.id }, data: { priceXof: 9999 } });
    const attempt = await engine.startPayment(token, hold.id, { method, requestKey: 'attempt-1' });
    expect(attempt).toMatchObject({ method, expectedXof: 3750, currency: 'XOF', state: 'pending' });
    expect(await competitor.read(token, hold.id)).toMatchObject({
      booking: null,
      hold: { totalXof: 12500, depositXof: 3750, balanceXof: 8750, policyVersion: 'sample-v1', holdMinutes: 15 },
      attempts: [{ id: attempt.id, method, providerReference: attempt.providerReference }],
    });
    expect(await competitor.startPayment(token, hold.id, { method, requestKey: 'attempt-1' })).toEqual(attempt);
    await expect(engine.startPayment(token, hold.id, { method, requestKey: 'another-attempt' })).rejects.toMatchObject({ code: 'payment_unresolved' });
    await expect(engine.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });

    await changeEvidence(attempt.id, { status: 'settled' });
    await Promise.all([
      engine.refreshPayment(token, hold.id, attempt.id),
      competitor.refreshPayment(token, hold.id, attempt.id),
    ]);
    const confirmed = await engine.read(token, hold.id);
    expect(confirmed.booking).toMatchObject({ paymentAttemptId: attempt.id, reference: expect.stringMatching(/^CP-DEMO-/) });
    expect(confirmed.hold.state).toBe('confirmed');
    expect(await db.booking.count({ where: { holdId: hold.id } })).toBe(1);

    await changeEvidence(attempt.id, { status: 'declined' });
    await expect(competitor.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'settled' });
    expect(await engine.read(token, hold.id)).toEqual(confirmed);
    expect((await events(attempt.id)).filter(event => event.kind === 'confirmed')).toHaveLength(1);
    await expect(engine.hold(await engine.createGuest(), diningInput(3))).rejects.toMatchObject({ code: 'unavailable' });
  });

  it.each(paymentMethods)('%s records verified decline and provider expiry as distinct terminal outcomes', async method => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    const decline = await engine.startPayment(token, hold.id, { method, requestKey: 'decline' });
    await changeEvidence(decline.id, { status: 'declined' });
    await expect(engine.refreshPayment(token, hold.id, decline.id)).resolves.toMatchObject({ state: 'declined' });
    expect((await engine.read(token, hold.id)).hold.state).toBe('retryable');
    const retry = await competitor.startPayment(token, hold.id, { method, requestKey: 'retry' });
    expect(retry.providerReference).not.toBe(decline.providerReference);
    await changeEvidence(retry.id, { status: 'expired' });
    await expect(engine.refreshPayment(token, hold.id, retry.id)).resolves.toMatchObject({ state: 'expired' });
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, hold: { state: 'retryable' } });
    expect((await events(decline.id)).map(event => event.kind)).toContain('declined');
    expect((await events(retry.id)).map(event => event.kind)).toContain('expired');
  });

  it('routes late money to reconciliation after the exact hold deadline and replacement claim', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput(4));
    const attempt = await engine.startPayment(token, hold.id, { method: 'wave', requestKey: 'first' });
    now = hold.expiresAt;
    const replacement = await competitor.hold(await competitor.createGuest(), diningInput(4));
    await expect(engine.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, hold: { state: 'expired' } });
    await changeEvidence(attempt.id, { status: 'settled' });
    await engine.refreshPayment(token, hold.id, attempt.id);
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, hold: { state: 'expired' }, attempts: [{ state: 'settled' }] });
    expect(await events(attempt.id)).toContainEqual(expect.objectContaining({ kind: 'late_settlement' }));
    expect(await db.bookingHold.findUnique({ where: { id: replacement.id } })).toMatchObject({ state: 'held' });
  });

  it('does not open a second payment when the same guest reselects a slot with unresolved payment', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput(4));
    const attempt = await engine.startPayment(token, hold.id, { method: 'wave', requestKey: 'first' });
    now = hold.expiresAt;
    const replacement = await competitor.hold(token, diningInput(4));
    await expect(competitor.startPayment(token, replacement.id, { method: 'card', requestKey: 'retry' }))
      .rejects.toMatchObject({ code: 'payment_unresolved' });
    expect(await db.paymentAttempt.count({ where: { holdId: replacement.id } })).toBe(0);
    await changeEvidence(attempt.id, { status: 'expired' });
    await engine.refreshPayment(token, hold.id, attempt.id);
    await expect(competitor.startPayment(token, replacement.id, { method: 'card', requestKey: 'retry' }))
      .resolves.toMatchObject({ holdId: replacement.id, state: 'pending', method: 'card' });
  });

  it('rechecks the clock after provider verification and rejects a hold that expired in the interim', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    const attempt = await engine.startPayment(token, hold.id, { method: 'wave', requestKey: 'first' });
    await changeEvidence(attempt.id, { status: 'settled' });
    now = new Date(hold.expiresAt.getTime() - 1);
    const verifying = new BookingEngine(peer, clock, undefined, tx => {
      const provider = new FakeProvider(persistedFakeStore(tx));
      return {
        create: request => provider.create(request),
        async verify(reference) {
          const evidence = await provider.verify(reference);
          now = hold.expiresAt;
          return evidence;
        },
      };
    });
    await verifying.refreshPayment(token, hold.id, attempt.id);
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, hold: { state: 'expired' } });
    expect(await events(attempt.id)).toContainEqual(expect.objectContaining({ kind: 'late_settlement', observedAt: now }));
  });

  it('blocks a retry when verification is unavailable or from a different attempt', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    const attempt = await engine.startPayment(token, hold.id, { method: 'card', requestKey: 'first' });
    const verifying = new BookingEngine(peer, clock, undefined, tx => {
      const provider = new FakeProvider(persistedFakeStore(tx));
      return {
        create: request => provider.create(request),
        async verify(reference) {
          if (now === clockStart) throw new Error('fixture verification unavailable');
          const evidence = await provider.verify(reference);
          return { ...evidence, attemptId: randomUUID(), status: 'settled' };
        },
      };
    });
    await expect(verifying.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });
    now = new Date(now.getTime() + 1);
    await expect(verifying.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null });
    expect((await events(attempt.id)).map(event => event.kind)).toEqual(['opened', 'verification_unavailable', 'evidence_mismatch']);
    await expect(engine.startPayment(token, hold.id, { method: 'orange_money', requestKey: 'second' }))
      .rejects.toMatchObject({ code: 'payment_unresolved' });
  });

  it.each([{ amountXof: 1 }, { currency: 'USD' }, { method: 'wave' as const }])('quarantines conflicting evidence %j', async change => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    const attempt = await engine.startPayment(token, hold.id, { method: 'card', requestKey: 'first' });
    await changeEvidence(attempt.id, { status: 'settled', ...change });
    await expect(engine.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });
    await expect(engine.refreshPayment(token, hold.id, attempt.id)).resolves.toMatchObject({ state: 'pending' });
    expect((await events(attempt.id)).filter(event => event.kind === 'evidence_mismatch')).toHaveLength(1);
    await expect(engine.startPayment(token, hold.id, { method: 'wave', requestKey: 'retry' })).rejects.toMatchObject({ code: 'payment_unresolved' });
    await changeEvidence(attempt.id, { amountXof: attempt.expectedXof, currency: 'XOF', method: 'card' });
    await engine.refreshPayment(token, hold.id, attempt.id);
    expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, attempts: [{ state: 'settled' }] });
  });

  it('records the second of two genuine settlements for staff without issuing another booking', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput());
    const first = await engine.startPayment(token, hold.id, { method: 'orange_money', requestKey: 'first' });
    await changeEvidence(first.id, { status: 'declined' });
    await engine.refreshPayment(token, hold.id, first.id);
    const retry = await engine.startPayment(token, hold.id, { method: 'card', requestKey: 'second' });
    await changeEvidence(retry.id, { status: 'settled' });
    await engine.refreshPayment(token, hold.id, retry.id);
    const booking = (await engine.read(token, hold.id)).booking;
    await changeEvidence(first.id, { status: 'settled' });
    await competitor.refreshPayment(token, hold.id, first.id);

    expect((await engine.read(token, hold.id)).booking).toEqual(booking);
    expect(await db.booking.count({ where: { holdId: hold.id } })).toBe(1);
    expect(await events(first.id)).toContainEqual(expect.objectContaining({
      kind: 'duplicate_settlement', evidence: expect.objectContaining({ transactionId: first.providerReference }),
    }));
  });

  it('rechecks capacity at settlement and keeps the result in reconciliation when inventory changed', async () => {
    const token = await engine.createGuest();
    const hold = await engine.hold(token, diningInput(4));
    const attempt = await engine.startPayment(token, hold.id, { method: 'card', requestKey: 'first' });
    await db.bookingResource.update({ where: { id: seed.covers.id }, data: { capacity: 2 } });
    await changeEvidence(attempt.id, { status: 'settled' });
    await engine.refreshPayment(token, hold.id, attempt.id);
    expect(await engine.read(token, hold.id)).toMatchObject({
      booking: null, hold: { state: 'released' }, attempts: [{ state: 'settled' }],
    });
    expect(await events(attempt.id)).toContainEqual(expect.objectContaining({ kind: 'capacity_conflict' }));
  });

  it('rolls back a failed retry and its partial fake transaction without taking capacity', async () => {
    const owner = await engine.createGuest();
    const hold = await engine.hold(owner, diningInput(4));
    const initial = await engine.startPayment(owner, hold.id, { method: 'card', requestKey: 'old' });
    await changeEvidence(initial.id, { status: 'declined' });
    await engine.refreshPayment(owner, hold.id, initial.id);
    let partialReference = '';
    const failing = new BookingEngine(peer, clock, undefined, tx => {
      const provider = new FakeProvider(persistedFakeStore(tx));
      return {
        verify: reference => provider.verify(reference),
        async create(request) {
          partialReference = (await provider.create(request)).transactionId;
          throw new Error('fixture rollback');
        },
      };
    });
    await expect(failing.startPayment(owner, hold.id, { method: 'wave', requestKey: 'new' })).rejects.toThrow('fixture rollback');
    expect(partialReference).toMatch(/^fake-demo-/);
    expect(await db.simulatedPayment.findUnique({ where: { transactionId: partialReference } })).toBeNull();
    expect(await engine.read(owner, hold.id)).toMatchObject({ hold: { state: 'retryable' }, attempts: [{ id: initial.id }] });
    await expect(engine.hold(await engine.createGuest(), diningInput(4))).resolves.toMatchObject({ state: 'held' });
  });
});

it('requires guest ownership and rejects externally supplied prices, methods, and settlement claims', async () => {
  const token = await engine.createGuest();
  const outsider = await engine.createGuest();
  const hold = await engine.hold(token, diningInput());
  const attempt = await engine.startPayment(token, hold.id, { method: 'card', requestKey: 'first' });
  for (const action of [
    () => engine.read(outsider, hold.id), () => engine.read(token, randomUUID()),
    () => engine.read('guessed-reference', hold.id), () => engine.release(outsider, hold.id),
    () => engine.startPayment(outsider, hold.id, { method: 'card', requestKey: 'second' }),
    () => engine.refreshPayment(outsider, hold.id, attempt.id),
    () => engine.refreshPayment(token, hold.id, randomUUID()),
  ]) {
    await expect(action()).rejects.toMatchObject({ code: 'not_found' });
  }
  await expect(engine.hold(token, { ...diningInput(), depositXof: 1 })).rejects.toMatchObject({ code: 'invalid_request' });
  await expect(engine.startPayment(token, hold.id, { method: 'other', requestKey: 'second' })).rejects.toMatchObject({ code: 'invalid_request' });
  await expect(engine.startPayment(token, hold.id, {
    method: 'card', requestKey: 'second', status: 'settled',
  })).rejects.toMatchObject({ code: 'invalid_request' });
  expect(await engine.read(token, hold.id)).toMatchObject({ booking: null, attempts: [{ state: 'pending' }] });
});

describe('payment protection across replacement holds', () => {
  async function counts() {
    return { attempts: await db.paymentAttempt.count(), transactions: await db.simulatedPayment.count() };
  }

  async function expectBlocked(token: string, id: string) {
    const before = await counts();
    const result = await competitor.startPayment(token, id, { method: 'card', requestKey: randomUUID() })
      .then(attempt => attempt.state, error => error.code);
    expect({ result, ...await counts() }).toEqual({ result: 'payment_unresolved', ...before });
  }

  it.each(paymentMethods)('%s late settlement blocks a replacement even after reconnect and replay', async method => {
    const token = await engine.createGuest();
    const original = await engine.hold(token, diningInput(4));
    const attempt = await engine.startPayment(token, original.id, { method, requestKey: 'first' });
    now = original.expiresAt;
    const replacement = await engine.hold(token, diningInput(4));
    await changeEvidence(attempt.id, { status: 'settled' });
    await engine.refreshPayment(token, original.id, attempt.id);
    await peer.$disconnect();
    await competitor.refreshPayment(token, original.id, attempt.id);
    const history = await competitor.read(token, original.id);
    expect(history).toMatchObject({ booking: null, hold: { state: 'expired' },
      attempts: [{ providerReference: attempt.providerReference, state: 'settled' }] });
    expect((await events(attempt.id)).filter(event => event.kind === 'late_settlement')).toHaveLength(1);
    await expectBlocked(token, replacement.id);
  });

  it.each(['capacity_conflict', 'evidence_mismatch'])('protects a later reselection after %s', async kind => {
    const token = await engine.createGuest();
    const original = await engine.hold(token, diningInput(4));
    const attempt = await engine.startPayment(token, original.id, { method: 'wave', requestKey: 'first' });
    if (kind === 'capacity_conflict') {
      await db.bookingResource.update({ where: { id: seed.covers.id }, data: { capacity: 2 } });
    } else {
      await changeEvidence(attempt.id, { status: 'settled', currency: 'USD' });
      await engine.refreshPayment(token, original.id, attempt.id);
    }
    await changeEvidence(attempt.id, { status: 'settled', currency: 'XOF' });
    await engine.refreshPayment(token, original.id, attempt.id);
    expect(await events(attempt.id)).toContainEqual(expect.objectContaining({ kind }));
    now = original.expiresAt;
    const replacement = await engine.hold(token, diningInput(1));
    await expectBlocked(token, replacement.id);
    const other = await engine.createGuest();
    const independent = await engine.hold(other, diningInput(1));
    await expect(engine.startPayment(other, independent.id, { method: 'wave', requestKey: 'first' }))
      .resolves.toMatchObject({ state: 'pending' });
  });

  it('allows separate confirmed business and blocks a late payment observed before reselection', async () => {
    const token = await engine.createGuest();
    const first = await engine.hold(token, diningInput());
    const paid = await engine.startPayment(token, first.id, { method: 'card', requestKey: 'first' });
    await changeEvidence(paid.id, { status: 'settled' });
    await engine.refreshPayment(token, first.id, paid.id);
    const second = await engine.hold(token, diningInput());
    const late = await engine.startPayment(token, second.id, { method: 'wave', requestKey: 'second' });
    now = second.expiresAt;
    await changeEvidence(late.id, { status: 'settled' });
    await engine.refreshPayment(token, second.id, late.id);
    const replacement = await engine.hold(token, diningInput());
    await expectBlocked(token, replacement.id);
    expect((await engine.read(token, first.id)).booking?.paymentAttemptId).toBe(paid.id);
    expect((await engine.read(token, second.id)).booking).toBeNull();
  });

  it('serializes a retry racing a late callback and permits a different seating', async () => {
    const token = await engine.createGuest();
    const original = await engine.hold(token, diningInput());
    const attempt = await engine.startPayment(token, original.id, { method: 'wave', requestKey: 'first' });
    now = original.expiresAt;
    await changeEvidence(attempt.id, { status: 'settled' });
    const replacement = await engine.hold(token, diningInput());
    await Promise.all([expectBlocked(token, replacement.id), engine.refreshPayment(token, original.id, attempt.id)]);
    await expectBlocked(token, replacement.id);
    const next = await db.availabilityWindow.create({ data: {
      resourceId: seed.covers.id, startsAt: seed.seating.endsAt, endsAt: new Date('2030-06-15T22:00:00Z'),
    } });
    const independent = await engine.hold(token, { ...diningInput(), windowId: next.id, startsAt: next.startsAt });
    await expect(engine.startPayment(token, independent.id, { method: 'card', requestKey: 'new' }))
      .resolves.toMatchObject({ state: 'pending' });
  });
});
