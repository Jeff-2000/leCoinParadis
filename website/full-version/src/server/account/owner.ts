import {z} from 'zod';
import {restaurantEngine} from '../booking/restaurant';
import {BookingError} from '../booking/policy';
import {createHash} from 'node:crypto';
import {cookies} from 'next/headers';
import {sessionKey} from '../booking/visit';
import {expandedDb,expandedEnabled} from '../booking/expanded';
import {accountCookie,accountFor,grantCookie,grantFor} from './access';

// Everyone who may act on a record in this request: the browser's booking visit,
// a signed-in preview account and a scoped guest grant. A reference alone is none of these.
export async function currentOwner() {
  if(!expandedEnabled())return null;
  const jar=await cookies();
  const token=jar.get(sessionKey)?.value;
  const guest=token && /^[a-f0-9]{64}$/.test(token)?await expandedDb().bookingGuest.findUnique({
    where:{tokenHash:createHash('sha256').update(token).digest('hex')},select:{id:true}}):null;
  const account=await accountFor(jar.get(accountCookie)?.value);
  const grant=await grantFor(jar.get(grantCookie)?.value);
  return {token:guest?token!:null,guestId:guest?.id??null,account,grant};
}
export type CurrentOwner=NonNullable<Awaited<ReturnType<typeof currentOwner>>>;

export const quoteOwner=(owner:CurrentOwner)=>({guestId:owner.guestId,accountId:owner.account?.id??null,
  grantQuoteId:owner.grant?.quoteId??null});
export const holdOwner=(owner:CurrentOwner)=>({accountId:owner.account?.id??null,grant:owner.grant});

export const creditOwner=(owner:CurrentOwner)=>({guestId:owner.guestId,accountId:owner.account?.id,sourceHoldId:owner.grant?.holdId});


export async function quoteCheckout(quoteId:unknown,holdId:unknown) {
  if(typeof quoteId!=='string'||typeof holdId!=='string'||!z.uuid().safeParse(quoteId).success||
    !z.uuid().safeParse(holdId).success)return null;
  const owner=await currentOwner();
  if(!owner)return null;
  const access={...quoteOwner(owner),quoteId,grantHoldId:owner.grant?.holdId};
  try {
    return {access,record:await restaurantEngine().read(access,holdId)};
  } catch(error) {
    if(error instanceof BookingError && error.code==='not_found')return null;
    throw error;
  }
}
