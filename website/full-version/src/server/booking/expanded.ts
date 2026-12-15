import {BookingError} from './policy';
import {restaurantDb,restaurantEnabled} from './restaurant';

// Phases 8-11 run only in the private review or test cluster. The access key
// is generated per run by scripts/booking/verify.sh and never committed.
export function expandedEnabled() {
  return process.env.CP_EXPANDED_REVIEW==='1' && restaurantEnabled() &&
    /^[a-f0-9]{64}$/.test(process.env.CP_ACCESS_KEY??'');
}

export function expandedDb() {
  if(!expandedEnabled())throw new BookingError('not_found');
  return restaurantDb();
}

export const day=86_400_000;
export const isoDay=(value:Date)=>value.toISOString().slice(0,10);
export const validIsoDay=(value:unknown):value is string=>
  typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value+'T00:00:00Z'));
