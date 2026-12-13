import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { business } from '../../config/business';
import { BookingEngine } from './engine';
import { BookingError, parseInput } from './policy';

const runtime = globalThis as typeof globalThis & { restaurantClient?: PrismaClient };
const maxParty = 4; // Fictional online threshold, independent of remaining covers.
const request = z.strictObject({
  windowId: z.uuid(), quantity: z.number().int().min(1).max(maxParty),
  requestKey: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
});
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: business.timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function restaurantEnabled() {
  return process.env.CP_RESTAURANT_REVIEW === '1' && !!process.env.CP_BOOKING_TEST_DATABASE_URL;
}

export function restaurantDb() {
  if (!restaurantEnabled()) throw new BookingError('unavailable');
  return runtime.restaurantClient ??= new PrismaClient();
}

export function restaurantEngine() {
  return new BookingEngine(restaurantDb());
}

export async function restaurantAvailability(token?: string, currentHoldId?: string) {
  const db = restaurantDb();
  const current = token && currentHoldId ? (await restaurantEngine().read(token, currentHoldId)).hold : null;
  const now = new Date();
  const [variant, windows] = await db.$transaction([
    db.bookingVariant.findUniqueOrThrow({ where: { key: 'dining-seating' } }),
    db.availabilityWindow.findMany({
      where: { resource: { key: 'dining-covers' }, startsAt: { gt: now } },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true, startsAt: true, resource: { select: { capacity: true } },
        holds: {
          where: { multi: false, OR: [{ state: 'confirmed' }, { state: 'held', expiresAt: { gt: now } }] },
          select: { units: true, id: true, state: true },
        },
        // A multi hold, such as an accepted group quote, occupies covers through its claims.
        claims: {
          where: { hold: { OR: [{ state: 'confirmed' }, { state: 'held', expiresAt: { gt: now } }] } },
          select: { units: true, holdId: true },
        },
      },
    }),
  ]);
  // The fixture has disjoint seatings. The locked engine rechecks the full
  // occupancy timeline at allocation, including concurrent bookings.
  const slots = windows.map(window => {
    const formatted = clock.format(window.startsAt);
    const occupied = window.holds.reduce((total, hold) =>
      total + (hold.state === 'held' && hold.id === current?.id ? 0 : hold.units), 0) +
      window.claims.reduce((total, claim) => total + (claim.holdId === current?.id ? 0 : claim.units), 0);
    return { id: window.id, date: formatted.slice(0, 10), time: formatted.slice(-5),
      remaining: Math.max(0, window.resource.capacity - occupied) };
  });
  return { slots, priceXof: variant.priceXof, maxParty };
}

export async function reserveRestaurant(token: string, input: z.infer<typeof request>, currentHoldId?: string) {
  const validated = parseInput(request, input);
  const db = restaurantDb();
  const window = await db.availabilityWindow.findFirst({
    where: { id: validated.windowId, resource: { key: 'dining-covers' } },
  });
  if (!window) throw new BookingError('not_found');
  const variant = await db.bookingVariant.findUniqueOrThrow({ where: { key: 'dining-seating' } });
  return restaurantEngine().hold(token, { ...validated, variantId: variant.id, startsAt: window.startsAt }, { currentHoldId });
}
