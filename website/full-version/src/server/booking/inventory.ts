import type { AvailabilityWindow, BookingHold, BookingResource, BookingVariant, Prisma } from '@prisma/client';
import { BookingError } from './policy';

type Slot = Pick<BookingHold, 'startsAt' | 'serviceEndsAt' | 'occupiedUntil' | 'units'>;

// Always acquire this lock before reading allocations or changing their capacity state.
export async function lockResource(tx: Prisma.TransactionClient, resourceId: string) {
  const [resource] = await tx.$queryRaw<BookingResource[]>`
    SELECT "id", "key", "kind"::text, "capacity"
    FROM "BookingResource"
    WHERE "id" = ${resourceId}::uuid
    FOR UPDATE
  `;
  if (!resource) throw new BookingError('not_found');
  return resource;
}

export function selectSlot(resource: BookingResource, window: AvailabilityWindow, variant: BookingVariant,
  startsAt: Date, quantity: number, now: Date): Slot {
  if (startsAt <= now || startsAt < window.startsAt || variant.resourceKind !== resource.kind) {
    throw new BookingError('unavailable');
  }
  if (variant.priceBasis === 'per_cover') {
    if (resource.kind !== 'covers' || startsAt.getTime() !== window.startsAt.getTime() || quantity > resource.capacity) {
      throw new BookingError('unavailable');
    }
    return { startsAt, serviceEndsAt: window.endsAt, occupiedUntil: window.endsAt, units: quantity };
  }
  if (resource.kind !== 'staff' || quantity !== 1 || !variant.durationMinutes) throw new BookingError('unavailable');
  const serviceEndsAt = new Date(startsAt.getTime() + variant.durationMinutes * 60_000);
  const occupiedUntil = new Date(serviceEndsAt.getTime() + variant.bufferMinutes * 60_000);
  if (occupiedUntil > window.endsAt) throw new BookingError('unavailable');
  return { startsAt, serviceEndsAt, occupiedUntil, units: quantity };
}

export async function expireHolds(tx: Prisma.TransactionClient, resourceId: string, now: Date) {
  await tx.bookingHold.updateMany({
    where: { window: { resourceId }, state: { in: ['held', 'retryable'] }, expiresAt: { lte: now } },
    data: { state: 'expired' },
  });
}

// Sum quantity at each interval boundary. End and start at the same instant are grouped
// before taking the peak, so adjacent appointments never overlap. Single holds occupy
// their own window. A multi hold occupies only its claims, possibly on several resources.
export async function hasCapacity(tx: Prisma.TransactionClient, resource: BookingResource,
  slot: Pick<Slot, 'startsAt' | 'occupiedUntil' | 'units'>, now: Date, excludingHoldId?: string) {
  const [result] = await tx.$queryRaw<{ peak: bigint }[]>`
    WITH occupied AS (
      SELECT h."startsAt", h."occupiedUntil", h."units"
      FROM "BookingHold" h
      JOIN "AvailabilityWindow" w ON w."id" = h."windowId"
      WHERE w."resourceId" = ${resource.id}::uuid
        AND NOT h."multi"
        AND (h."state" = 'confirmed' OR (h."state" = 'held' AND h."expiresAt" > ${now}::timestamptz))
        AND h."startsAt" < ${slot.occupiedUntil}::timestamptz
        AND h."occupiedUntil" > ${slot.startsAt}::timestamptz
        AND h."id" IS DISTINCT FROM ${excludingHoldId ?? null}::uuid
      UNION ALL
      SELECT c."startsAt", c."occupiedUntil", c."units"
      FROM "BookingClaim" c
      JOIN "BookingHold" h ON h."id" = c."holdId"
      JOIN "AvailabilityWindow" w ON w."id" = c."windowId"
      WHERE w."resourceId" = ${resource.id}::uuid
        AND (h."state" = 'confirmed' OR (h."state" = 'held' AND h."expiresAt" > ${now}::timestamptz))
        AND c."startsAt" < ${slot.occupiedUntil}::timestamptz
        AND c."occupiedUntil" > ${slot.startsAt}::timestamptz
        AND h."id" IS DISTINCT FROM ${excludingHoldId ?? null}::uuid
    ), boundaries AS (
      SELECT greatest("startsAt", ${slot.startsAt}::timestamptz) AS at, "units" AS delta FROM occupied
      UNION ALL
      SELECT "occupiedUntil" AS at, -"units" AS delta FROM occupied
    ), timeline AS (
      SELECT sum(sum(delta)) OVER (ORDER BY at) AS used FROM boundaries GROUP BY at
    )
    SELECT coalesce(max(used), 0)::bigint AS peak FROM timeline
  `;
  if (!result) throw new Error('Availability query returned no result.');
  return result.peak + BigInt(slot.units) <= BigInt(resource.capacity);
}

// Read-only occupancy for availability displays. The locked engine rechecks it.
export async function occupancy(tx: Prisma.TransactionClient, resourceKey: string, now: Date, excludingHoldId?: string) {
  const active = { OR: [{ state: 'confirmed' as const }, { state: 'held' as const, expiresAt: { gt: now } }] };
  const exclude = excludingHoldId ? { id: { not: excludingHoldId } } : {};
  const [single, claims] = await Promise.all([
    tx.bookingHold.findMany({
      where: { ...exclude, ...active, multi: false, window: { resource: { key: resourceKey } }, occupiedUntil: { gt: now } },
      select: { startsAt: true, occupiedUntil: true, units: true, windowId: true },
    }),
    tx.bookingClaim.findMany({
      where: { hold: { ...exclude, ...active }, window: { resource: { key: resourceKey } }, occupiedUntil: { gt: now } },
      select: { startsAt: true, occupiedUntil: true, units: true, windowId: true },
    }),
  ]);
  return [...single, ...claims];
}

// Lock several resources in one stable order so concurrent multi-resource claims never deadlock.
export async function lockResources(tx: Prisma.TransactionClient, resourceIds: Iterable<string>) {
  const locked: BookingResource[] = [];
  for (const id of [...new Set(resourceIds)].sort()) locked.push(await lockResource(tx, id));
  return locked;
}
