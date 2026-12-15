import {cookies} from 'next/headers';
import type {ServiceKind} from '@/i18n/restaurant-routes';
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {BookingError} from './policy';
import {restaurantDb,restaurantEngine,restaurantEnabled} from './restaurant';

export const sessionKey='cp-visit';
export const contactKey = (kind:ServiceKind,quoteId?:string|null) =>
  kind==='restaurant'?'cp-contact':'cp-'+kind+'-contact'+(quoteId?'-'+quoteId:'');

export async function visit(kind:ServiceKind='restaurant',requestedHold?:string|null) {
  if(kind==='quote'||!restaurantEnabled()||(requestedHold&&!z.uuid().safeParse(requestedHold).success)) return null;
  const token=(await cookies()).get(sessionKey)?.value;
  if(!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const guest=await restaurantDb().bookingGuest.findUnique({
    where:{tokenHash:createHash('sha256').update(token).digest('hex')},
    select:{id:true,holds:{where:{id:requestedHold??undefined,variant:{service:{kind}},creditUse:{is:null}},orderBy:{requestedAt:'desc'},take:1,select:{id:true}}}
  });
  if(!guest) return null;
  const holdId=guest.holds[0]?.id;
  const record=holdId?await restaurantEngine().read(token,holdId):null;
  return {token,record};
}
export type RecordView = NonNullable<NonNullable<Awaited<ReturnType<typeof visit>>>['record']>;

export function outcome({booking,hold,attempts}:RecordView) {
  const attempt=attempts.at(-1);
  const events=attempts.flatMap(item=>item.events.map(event=>event.kind));
  if(events.includes('late_settlement')) return 'late';
  if(events.some(kind=>['evidence_mismatch','duplicate_settlement','capacity_conflict'].includes(kind))) return 'staff';
  if(booking) return 'confirmed';
  if(attempt?.state==='pending') return hold.state==='held' && !attempt.events.some(e=>e.kind==='verification_unavailable')?'pending':'uncertain';
  if(attempt?.state==='settled') return 'staff';
  if(hold.state!=='held' && hold.state!=='retryable') return 'expired';
  return attempt?'decline':null;
}
export function blocked(record:RecordView) {
  const result=outcome(record);
  return result && !['expired','decline','confirmed'].includes(result);
}

export function recoverable(error:unknown) {
  if(!(error instanceof BookingError)) throw error;
  return error.code;
}
