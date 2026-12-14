import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import {disciplines,lessonFixtures,lessonStartMinutes,type Discipline} from '../../content/expanded-fixtures';
import {day,expandedDb,isoDay} from './expanded';
import {appointmentAvailability,reserveAppointment} from './appointment';
import {hasCapacity,lockResource,selectSlot} from './inventory';
import {BookingError,parseInput} from './policy';
import {restaurantEngine} from './restaurant';

const minute=60_000;
const key=z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
export const isDiscipline=(value:unknown):value is Discipline=>disciplines.includes(value as Discipline);

async function variant(discipline:Discipline,format:'single'|'package') {
  const row=await expandedDb().bookingVariant.findUnique({where:{key:'lesson-'+discipline+'-'+format}});
  if(!row?.durationMinutes)throw new BookingError('not_found');
  return {...row,durationMinutes:row.durationMinutes};
}

export async function lessonAvailability(discipline:Discipline,excludeId?:string) {
  return appointmentAvailability(await variant(discipline,'single'),lessonStartMinutes,excludeId,lessonFixtures[discipline].resource);
}

const single=z.strictObject({discipline:z.enum(disciplines),windowId:z.uuid(),startsAt:z.iso.datetime(),requestKey:key});
export async function reserveLesson(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(single,input);
  const lesson=await variant(details.discipline,'single');
  return reserveAppointment(token,details,lesson,lessonStartMinutes,currentHoldId,
    lessonFixtures[details.discipline].resource,{kind:'lesson',format:'single',discipline:details.discipline,minutes:lesson.durationMinutes});
}

export type PlannedLesson={original:string;startsAt:string|null;available:boolean;windowId:string|null;
  replaced:boolean;deferred:boolean;suggestions:string[]};

// Weekly series from the first chosen start. A conflict is never dropped or moved
// silently: the guest picks a suggested replacement or keeps that session as a credit.
export async function planSeries(discipline:Discipline,first:string,count:number,swaps:Record<string,string>,
  excludeId?:string):Promise<PlannedLesson[]> {
  const {dates}=await lessonAvailability(discipline,excludeId);
  const slots=[...dates.values()].flat();
  const at=(iso:string)=>slots.find(slot=>slot.startsAt===iso);
  const start=Date.parse(first);
  if(Number.isNaN(start))return [];
  const chosen=new Set<string>();
  return Array.from({length:count},(_,i)=>{
    const original=new Date(start+i*7*day).toISOString();
    const swap=swaps[original.slice(0,10)];
    const target=swap===''?null:swap&&at(swap)?.available?swap:original;
    const slot=target?at(target):undefined;
    const available=Boolean(slot?.available && !chosen.has(target!));
    if(available)chosen.add(target!);
    if(swap==='')return {original,startsAt:null,available:false,windowId:null,replaced:false,deferred:true,suggestions:[]};
    const suggestions=available?[]:slots.filter(item=>item.available && !chosen.has(item.startsAt) &&
      Math.abs(Date.parse(item.startsAt)-Date.parse(original))<=3*day).sort((a,b)=>
      Math.abs(Date.parse(a.startsAt)-Date.parse(original))-Math.abs(Date.parse(b.startsAt)-Date.parse(original)))
      .slice(0,3).map(item=>item.startsAt);
    return {original,startsAt:target,available,windowId:available?slot!.windowId:null,
      replaced:Boolean(swap&&swap!==original),deferred:false,suggestions};
  });
}

const pack=z.strictObject({
  discipline:z.enum(disciplines),mode:z.enum(['recurring','flexible']),
  starts:z.array(z.iso.datetime()).min(1).max(12),requestKey:key,
});
// Purchase of a package holds every scheduled session in one transaction. Credits
// are created only after the deposit is verified (BookingEngine.afterConfirmed).
export async function reservePackage(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(pack,input);
  const fixture=lessonFixtures[details.discipline];
  if(details.starts.length>fixture.package.sessions||new Set(details.starts).size!==details.starts.length)
    throw new BookingError('invalid_request');
  const row=await variant(details.discipline,'package');
  const db=expandedDb();
  const validity=Date.now()+fixture.package.validityDays*day;
  const claims=await Promise.all(details.starts.map(async iso=>{
    const startsAt=new Date(iso);
    if(+startsAt>=validity)throw new BookingError('credit_expired');
    const window=await db.availabilityWindow.findFirst({
      where:{resource:{key:fixture.resource},startsAt:{lte:startsAt},endsAt:{gt:startsAt}},
    });
    if(!window||!lessonStartMinutes.some(offset=>+startsAt===+window.startsAt+offset*minute))
      throw new BookingError('unavailable');
    return {windowId:window.id,startsAt,occupiedUntil:new Date(+startsAt+(row.durationMinutes+row.bufferMinutes)*minute),
      units:1,priceXof:0};
  }));
  return restaurantEngine().holdClaims(token,{
    variantId:row.id,requestKey:details.requestKey,claims,totalXof:row.priceXof,
    details:{kind:'lesson',format:'package',discipline:details.discipline,mode:details.mode,
      sessions:fixture.package.sessions,scheduled:details.starts},
  },{currentHoldId});
}

export type CreditOwner={guestId?:string|null;accountId?:string|null;sourceHoldId?:string|null};
function creditScope(owner:CreditOwner) {
  return [
    ...(owner.guestId?[{guestId:owner.guestId}]:[]),
    ...(owner.accountId?[{accountId:owner.accountId}]:[]),
    ...(owner.sourceHoldId?[{sourceHoldId:owner.sourceHoldId}]:[]),
  ];
}
const credit=z.strictObject({entitlementId:z.uuid(),windowId:z.uuid(),startsAt:z.iso.datetime(),requestKey:key});

// Locks the entitlement first. Retries with the same key return the same lesson, and
// competing requests serialize so a credit is consumed exactly once.
export async function bookWithCredit(owner:CreditOwner,input:unknown) {
  const details=parseInput(credit,input);
  const db=expandedDb();
  return db.$transaction(async tx=>{
    const [locked]=await tx.$queryRaw<{id:string}[]>`
      SELECT "id" FROM "LessonEntitlement" WHERE "id" = ${details.entitlementId}::uuid FOR UPDATE`;
    if(!locked)throw new BookingError('not_found');
    const entitlement=await tx.lessonEntitlement.findFirst({
      where:{id:details.entitlementId,OR:creditScope(owner)},include:{uses:{include:{hold:true}}},
    });
    if(!entitlement)throw new BookingError('not_found');
    const previous=entitlement.uses.find(use=>use.requestKey===details.requestKey);
    if(previous){
      if(!previous.hold || previous.hold.windowId!==details.windowId || +previous.hold.startsAt!==Date.parse(details.startsAt))
        throw new BookingError('conflicting_request');
      return {use:previous,hold:previous.hold};
    }
    const now=new Date();
    const startsAt=new Date(details.startsAt);
    if(entitlement.validUntil<=now||startsAt>=entitlement.validUntil)throw new BookingError('credit_expired');
    if(entitlement.uses.length>=entitlement.credits)throw new BookingError('no_credit');
    const discipline=entitlement.discipline as Discipline;
    const lesson=await tx.bookingVariant.findUniqueOrThrow({where:{key:'lesson-'+discipline+'-single'}});
    const window=await tx.availabilityWindow.findUnique({where:{id:details.windowId},include:{resource:true}});
    if(!window||window.resource.key!==lessonFixtures[discipline].resource)throw new BookingError('not_found');
    if(!lessonStartMinutes.some(offset=>+startsAt===+window.startsAt+offset*minute))throw new BookingError('unavailable');
    const resource=await lockResource(tx,window.resourceId);
    const slot=selectSlot(resource,window,lesson,startsAt,1,now);
    if(!await hasCapacity(tx,resource,slot,now))throw new BookingError('unavailable');
    const source=await tx.bookingHold.findUniqueOrThrow({where:{id:entitlement.sourceHoldId}});
    const hold=await tx.bookingHold.create({data:{
      ...slot,guestId:entitlement.guestId,windowId:window.id,variantId:lesson.id,requestKey:'credit-'+randomUUID(),
      state:'confirmed',requestedAt:now,expiresAt:slot.startsAt,totalXof:0,depositXof:0,balanceXof:0,
      currency:source.currency,depositPercent:source.depositPercent,rounding:source.rounding,holdMinutes:1,
      policyVersion:source.policyVersion,contactHash:source.contactHash,accountId:entitlement.accountId,
      details:{kind:'lesson',format:'credit',discipline,entitlementId:entitlement.id},
    }});
    const use=await tx.creditUse.create({data:{entitlementId:entitlement.id,holdId:hold.id,requestKey:details.requestKey,
      reference:'CP-COURS-'+randomUUID().slice(0,8).toUpperCase(),createdAt:now}});
    return {use,hold};
  },{isolationLevel:'ReadCommitted'});
}

export async function entitlementsFor(owner:CreditOwner) {
  const where=creditScope(owner);
  if(!where.length)return [];
  const list=await expandedDb().lessonEntitlement.findMany({
    where:{OR:where},orderBy:{createdAt:'desc'},
    include:{uses:{include:{hold:true,claim:true},orderBy:{createdAt:'asc'}},sourceHold:{include:{booking:true}}},
  });
  return list.map(item=>({...item,remaining:item.credits-item.uses.length,expired:item.validUntil<=new Date()}));
}

export const lessonDay=(iso:string)=>isoDay(new Date(iso));
