import {z} from 'zod';
import {requestPolicy} from '../../content/expanded-fixtures';
import {expandedDb} from '../booking/expanded';
import {BookingError} from '../booking/policy';
import {outcome} from '../booking/visit';
import {lockQuote} from '../booking/engine';

const holdInclude={
  booking:true,claims:{orderBy:{startsAt:'asc' as const}},requests:{orderBy:{createdAt:'asc' as const}},
  creditUse:true,entitlement:{include:{uses:true}},
  variant:{include:{service:true}},
  attempts:{include:{events:{select:{kind:true,observedAt:true}}},orderBy:{createdAt:'asc' as const}},
};

export type Owner={accountId?:string|null;grant?:{holdId:string|null;quoteId:string|null;emailHash:string}|null};

export async function customerRecords(owner:Owner) {
  const db=expandedDb();
  const holdWhere=owner.accountId?{accountId:owner.accountId}:owner.grant?.holdId?{id:owner.grant.holdId}:null;
  const quoteWhere=owner.accountId?{accountId:owner.accountId}:owner.grant?.quoteId?{id:owner.grant.quoteId}:null;
  const [holds,quotes,entitlements]=await Promise.all([
    // Account views list paid or credit bookings and payment attempts, never abandoned holds.
    holdWhere?db.bookingHold.findMany({where:{...holdWhere,OR:[{booking:{isNot:null}},{creditUse:{isNot:null}},
      {attempts:{some:{}}}]},include:holdInclude,orderBy:{startsAt:'asc'}}):[],
    quoteWhere?db.quote.findMany({where:quoteWhere,include:{revisions:{orderBy:{number:'desc'}}},orderBy:{createdAt:'desc'}}):[],
    owner.accountId||owner.grant?.holdId?db.lessonEntitlement.findMany({where:{OR:[
      ...(owner.accountId?[{accountId:owner.accountId}]:[]),
      ...(owner.grant?.holdId?[{sourceHoldId:owner.grant.holdId}]:[]),
    ]},include:{uses:true}}):[],
  ]);
  return {
    holds:holds.map(hold=>({...hold,outcome:hold.creditUse?'confirmed' as const:outcome({hold,booking:hold.booking,attempts:hold.attempts})})),
    quotes,
    entitlements:entitlements.map(item=>({...item,remaining:item.credits-item.uses.length,expired:item.validUntil<=new Date()})),
  };
}
export type CustomerHold=Awaited<ReturnType<typeof customerRecords>>['holds'][number];

export function ownsHold(hold:{id:string;accountId:string|null},owner:Owner) {
  return Boolean((owner.accountId&&hold.accountId===owner.accountId)||(owner.grant?.holdId===hold.id));
}

export async function customerHold(owner:Owner,holdId:string) {
  if(!z.uuid().safeParse(holdId).success)throw new BookingError('not_found');
  const hold=await expandedDb().bookingHold.findUnique({where:{id:holdId},include:holdInclude});
  if(!hold||!ownsHold(hold,owner))throw new BookingError('not_found');
  return {...hold,outcome:hold.creditUse?'confirmed' as const:outcome({hold,booking:hold.booking,attempts:hold.attempts})};
}

// Requests are recorded for staff. Nothing is moved, cancelled or refunded automatically.
export type RequestKind='change'|'cancel'|'refund_review';
export async function submitRequest(owner:Owner,holdId:string,kind:RequestKind) {
  const db=expandedDb();
  return db.$transaction(async tx=>{
    if(!z.uuid().safeParse(holdId).success)throw new BookingError('not_found');
    const [row]=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "BookingHold" WHERE "id" = ${holdId}::uuid FOR UPDATE`;
    if(!row)throw new BookingError('not_found');
    const hold=await tx.bookingHold.findUniqueOrThrow({where:{id:holdId},include:{booking:true,creditUse:true,requests:true,
      attempts:{include:{events:true}}}});
    if(!ownsHold(hold,owner))throw new BookingError('not_found');
    const existing=hold.requests.find(item=>item.kind===kind);
    if(existing)return existing;
    const now=new Date();
    const hours=(+hold.startsAt-+now)/3_600_000;
    const confirmed=Boolean(hold.booking||hold.creditUse);
    const exception=hold.attempts.some(a=>a.events.some(e=>['late_settlement','duplicate_settlement','capacity_conflict',
      'evidence_mismatch'].includes(e.kind)));
    const cancelled=hold.requests.some(item=>item.kind==='cancel'&&item.status==='received');
    let reason:string;
    let status:'received'|'refused';
    if(kind==='refund_review'){
      [status,reason]=exception||cancelled?['received','eligible_review']:['refused','no_refund_basis'];
    }else if(!confirmed){
      [status,reason]=['refused','not_confirmed'];
    }else if(hours<(kind==='change'?requestPolicy.changeCutoffHours:requestPolicy.cancelCutoffHours)){
      [status,reason]=['refused','inside_cutoff'];
    }else [status,reason]=['received','within_policy'];
    // A refusal is shown immediately and not stored, so the guest can ask again once eligible.
    if(status==='refused')return {id:null,holdId,kind,status,reason,createdAt:now};
    return tx.customerRequest.create({data:{holdId,kind,status,reason,createdAt:now}});
  });
}

// One-time association. The grant proves control of the address the account also proved.
export async function linkGrantToAccount(accountId:string,grant:{holdId:string|null;quoteId:string|null;emailHash:string}) {
  const db=expandedDb();
  return db.$transaction(async tx=>{
    const account=await tx.customerAccount.findUniqueOrThrow({where:{id:accountId}});
    if(account.emailHash!==grant.emailHash)return 'mismatch' as const;
    const holdQuoteId=grant.holdId?(await tx.bookingHold.findUniqueOrThrow({where:{id:grant.holdId},
      select:{quoteRevision:{select:{quoteId:true}}}})).quoteRevision?.quoteId:undefined;
    if(holdQuoteId&&grant.quoteId&&holdQuoteId!==grant.quoteId)return 'other' as const;
    const quoteId=holdQuoteId??grant.quoteId;
    // Match the ordering used by quote payment before locking any hold row.
    if(quoteId)await lockQuote(tx,quoteId);
    if(grant.holdId){
      await tx.$queryRaw`SELECT "id" FROM "BookingHold" WHERE "id" = ${grant.holdId}::uuid FOR UPDATE`;
      const hold=await tx.bookingHold.findUniqueOrThrow({where:{id:grant.holdId}});
      if(hold.accountId===accountId)return 'already' as const;
      if(hold.accountId)return 'other' as const;
      const linked=await tx.bookingHold.updateMany({where:{id:hold.id,accountId:null,contactHash:grant.emailHash},data:{accountId}});
      if(linked.count!==1)return 'other' as const;
      await tx.lessonEntitlement.updateMany({where:{sourceHoldId:hold.id,accountId:null},data:{accountId}});
      if(holdQuoteId)await tx.quote.updateMany({where:{id:holdQuoteId,accountId:null},data:{accountId}});
    }
    if(grant.quoteId){
      const quote=await tx.quote.findUniqueOrThrow({where:{id:grant.quoteId}});
      if(quote.accountId&&quote.accountId!==accountId)return 'other' as const;
      if(quote.accountId===accountId&&!grant.holdId)return 'already' as const;
      await tx.quote.updateMany({where:{id:quote.id,accountId:null},data:{accountId}});
      await tx.bookingHold.updateMany({where:{quoteRevision:{quoteId:quote.id},accountId:null},data:{accountId}});
    }
    return 'linked' as const;
  });
}

export async function outbox(limit=40) {
  return expandedDb().previewOutbox.findMany({orderBy:{createdAt:'desc'},take:limit});
}
