import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';

export const fixtureArrival = '2030-06-15T18:00:00.000Z';

export async function seedBookingFixtures(db: PrismaClient, namespace = 'review') {
  return db.$transaction(async tx => {
    const restaurant = await tx.bookingService.upsert({
      where: { key: namespace + '-restaurant' }, update: {},
      create: { key: namespace + '-restaurant', kind: 'restaurant' },
    });
    const beauty = await tx.bookingService.upsert({
      where: { key: namespace + '-beauty' }, update: {},
      create: { key: namespace + '-beauty', kind: 'beauty' },
    });
    const covers = await tx.bookingResource.upsert({
      where: { key: namespace + '-covers' }, update: {},
      create: { key: namespace + '-covers', kind: 'covers', capacity: 4 },
    });
    const station = await tx.bookingResource.upsert({
      where: { key: namespace + '-staff' }, update: {},
      create: { key: namespace + '-staff', kind: 'staff', capacity: 1 },
    });
    const diningPrice = await tx.bookingVariant.upsert({
      where: { key: namespace + '-seating' }, update: {},
      create: { key: namespace + '-seating', serviceId: restaurant.id, resourceKind: 'covers', priceBasis: 'per_cover', priceXof: 6250 },
    });
    const beautyPrice = await tx.bookingVariant.upsert({
      where: { key: namespace + '-appointment' }, update: {},
      create: { key: namespace + '-appointment', serviceId: beauty.id, resourceKind: 'staff',
        priceBasis: 'fixed', priceXof: 12500, durationMinutes: 60, bufferMinutes: 15 },
    });
    const arrival = new Date(fixtureArrival);
    const shiftStart = new Date('2030-06-15T16:00:00.000Z');
    const seating = await tx.availabilityWindow.upsert({
      where: { resourceId_startsAt: { resourceId: covers.id, startsAt: arrival } }, update: {},
      create: { resourceId: covers.id, startsAt: arrival, endsAt: new Date('2030-06-15T20:00:00.000Z') },
    });
    const shift = await tx.availabilityWindow.upsert({
      where: { resourceId_startsAt: { resourceId: station.id, startsAt: shiftStart } }, update: {},
      create: { resourceId: station.id, startsAt: shiftStart, endsAt: new Date('2030-06-15T22:00:00.000Z') },
    });
    return { seating, shift, diningPrice, beautyPrice, covers, station };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = new PrismaClient();
  try {
    await seedBookingFixtures(db);
    console.log('Seeded fictional restaurant covers and beauty staff.');
  } finally {
    await db.$disconnect();
  }
}
