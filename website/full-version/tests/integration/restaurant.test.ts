import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { restaurantAvailability, restaurantDb, restaurantEngine, reserveRestaurant } from '../../src/server/booking/restaurant';

const db = restaurantDb();
const engine = restaurantEngine();
afterAll(async () => { await db.$disconnect(); });

function request(windowId: string, quantity = 2) {
  return { windowId, quantity, requestKey: randomUUID() };
}

describe('Restaurant checkout allocation', () => {
  it('limits inventory to review seatings, rejects quotes and rejects forged fields', async () => {
    const token = await engine.createGuest();
    const { slots, maxParty, priceXof } = await restaurantAvailability();
    expect(maxParty).toBe(4);
    expect(priceXof).toBe(6250);
    expect(new Set(slots.map(slot => slot.date)).size).toBe(42);
    expect(slots[0]?.time).toEqual('12:30');
    const sold = slots.find(slot => !slot.remaining)!;
    expect(slots.filter(slot => slot.date === sold.date).every(slot => !slot.remaining)).toBe(true);
    await expect(reserveRestaurant(token, request(sold.id))).rejects.toThrow('unavailable');
    await expect(reserveRestaurant(token, request(slots[0]!.id, 5))).rejects.toThrow('invalid_request');
    const forged = { ...request(slots[0]!.id), totalXof: 1 };
    await expect(reserveRestaurant(token, forged)).rejects.toThrow('invalid_request');
    const unrelated = await db.availabilityWindow.findFirstOrThrow({ where: { resource: { key: 'review-covers' } } });
    await expect(reserveRestaurant(token, request(unrelated.id))).rejects.toThrow('not_found');
    expect(await db.bookingHold.count({ where: { windowId: slots[0]!.id } })).toBe(0);
  });

  it('reuses the original deadline and serializes independent guests racing for the final two covers', async () => {
    const slot = (await restaurantAvailability()).slots[1]!;
    const owner = await engine.createGuest();
    const hold = await reserveRestaurant(owner, request(slot.id));
    expect(hold).toMatchObject({ totalXof: 12500, depositXof: 3750, balanceXof: 8750 });
    expect(+hold.expiresAt - +hold.requestedAt).toBe(900_000);
    expect(await reserveRestaurant(owner, request(slot.id), hold.id)).toEqual(hold);
    expect((await restaurantAvailability(owner, hold.id)).slots[1]?.remaining).toBe(4);
    expect((await restaurantAvailability()).slots[1]?.remaining).toBe(2);
    const rivals = await Promise.all([engine.createGuest(), engine.createGuest()]);
    const race = await Promise.allSettled(rivals.map(token => reserveRestaurant(token, request(slot.id))));
    expect(race.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(race.find(result => result.status === 'rejected')?.reason.message).toBe('unavailable');
    expect((await restaurantAvailability()).slots[1]?.remaining).toBe(0);
    await expect(reserveRestaurant(owner, request(slot.id, 3), hold.id)).rejects.toThrow('unavailable');
    expect((await engine.read(owner, hold.id)).hold.state).toBe('held');
  });

  it('atomically replaces a hold, rejects stale or foreign edits and protects pending attempts', async () => {
    const { slots } = await restaurantAvailability();
    const owner = await engine.createGuest();
    const outsider = await engine.createGuest();
    const first = await reserveRestaurant(owner, request(slots[2]!.id, 1));
    await expect(reserveRestaurant(outsider, request(slots[3]!.id), first.id)).rejects.toThrow('hold_inactive');
    await expect(restaurantAvailability(outsider, first.id)).rejects.toThrow('not_found');
    const next = await reserveRestaurant(owner, request(slots[3]!.id, 3), first.id);
    expect((await engine.read(owner, first.id)).hold.state).toBe('released');
    await expect(reserveRestaurant(owner, request(slots[4]!.id), first.id)).rejects.toThrow('hold_inactive');
    await engine.startPayment(owner, next.id, { method: 'wave', requestKey: randomUUID() });
    await expect(reserveRestaurant(owner, request(slots[4]!.id, 4), next.id)).rejects.toThrow('payment_unresolved');
    expect(await engine.read(owner, next.id)).toMatchObject({ hold: { state: 'held' }, attempts: [{ state: 'pending' }] });
  });
});
