import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';

// Run only in the disposable browser/test cluster or private review cluster.
// Abidjan is UTC year-round. Use complete local days starting tomorrow.
const db = new PrismaClient();
const anchor = new Date();
const day = 86_400_000;
anchor.setUTCHours(0, 0, 0, 0);
const seatingTimes = [12, 19, 21];
const duration = 2 * 3_600_000;
const capacity = 4;
const priceXof = 6250;
const soldDay = 3;

try {
  await db.$transaction(async tx => {
    const restaurant = await tx.bookingService.create({
      data: { key: 'dining-restaurant', kind: 'restaurant' },
    });
    const resource = await tx.bookingResource.create({
      data: { key: 'dining-covers', kind: 'covers', capacity },
    });
    const variant = await tx.bookingVariant.create({
      data: { key: 'dining-seating', serviceId: restaurant.id, resourceKind: 'covers', priceBasis: 'per_cover', priceXof },
    });
    const windows = await tx.availabilityWindow.createManyAndReturn({
      data: Array.from({ length: 42 }, (_, i) => seatingTimes.map(hour => {
        const startsAt = new Date(anchor.getTime() + day * (i + 1));
        startsAt.setUTCHours(hour, 30);
        return { resourceId: resource.id, startsAt, endsAt: new Date(startsAt.getTime() + duration) };
      })).flat(),
    });
    // Block all covers on the third sample day in the same database consulted
    // by the booking engine. This fixture represents unavailable inventory,
    // never a customer checkout or a fabricated payment.
    const block = await tx.bookingGuest.create({ data: { tokenHash: randomBytes(32).toString('hex') } });
    const totalXof = priceXof * capacity;
    const depositXof = Math.round(totalXof * 30 / 100);
    await tx.bookingHold.createMany({
      data: windows.filter(w => Math.floor((+w.startsAt - +anchor) / day) === soldDay).map(w => ({
        guestId: block.id, windowId: w.id, variantId: variant.id, requestKey: w.id,
        requestedAt: anchor, expiresAt: w.startsAt, startsAt: w.startsAt,
        serviceEndsAt: w.endsAt, occupiedUntil: w.endsAt, units: capacity, totalXof,
        depositXof, balanceXof: totalXof - depositXof, currency: 'XOF', depositPercent: 30,
        rounding: 'half-up', holdMinutes: (+w.startsAt - +anchor) / 60_000, policyVersion: 'fixture-blackout',
      })),
    });
  });
  console.log('Seeded 42 fictional restaurant dates including one sold-out day.');
} finally {
  await db.$disconnect();
}
