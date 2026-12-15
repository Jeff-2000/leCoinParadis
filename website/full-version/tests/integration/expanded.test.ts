import {randomUUID} from 'node:crypto';
import {afterAll,describe,expect,it} from 'vitest';
import {BookingEngine} from '../../src/server/booking/engine';
import {restaurantDb,restaurantEngine} from '../../src/server/booking/restaurant';
import {reserveStay,stayAvailability} from '../../src/server/booking/stay';
import {bookWithCredit,lessonAvailability,planSeries,reserveLesson,reservePackage} from '../../src/server/booking/lesson';
import {acceptQuote,issueRevision,requestQuote,roomItems,salonItems} from '../../src/server/booking/quote';
import {reserveBeauty} from '../../src/server/booking/beauty';
import {consumeLink,emailHash,requestGuestAccess,requestSignIn} from '../../src/server/account/access';
import {customerHold,linkGrantToAccount,submitRequest} from '../../src/server/account/customer';
import {staySoldOut} from '../../src/content/expanded-fixtures';

const db=restaurantDb();
const engine=restaurantEngine();
const day=86_400_000;
const tomorrow=()=>{const d=new Date();d.setUTCHours(0,0,0,0);return +d+day;};
const iso=(offset:number)=>new Date(tomorrow()+offset*day).toISOString().slice(0,10);
const key=()=>randomUUID();

async function guestId(token:string) {
  return engine.guestId(db as never,token);
}
async function settle(token:string,holdId:string,method:'card'|'wave'|'orange_money'='card',clock?:()=>Date) {
  const runner=clock?new BookingEngine(db,clock):engine;
  const attempt=await runner.startPayment(token,holdId,{method,requestKey:key()});
  await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
  await runner.refreshPayment(token,holdId,attempt.id);
  return attempt;
}
async function snapshot() {
  const [holds,claims,attempts,payments,bookings,entitlements,uses]=await Promise.all([db.bookingHold.count(),
    db.bookingClaim.count(),db.paymentAttempt.count(),db.simulatedPayment.count(),db.booking.count(),
    db.lessonEntitlement.count(),db.creditUse.count()]);
  return {holds,claims,attempts,payments,bookings,entitlements,uses};
}
async function lastLink() {
  const row=await db.previewOutbox.findFirstOrThrow({orderBy:{createdAt:'desc'}});
  return new URL(row.link!,'http://x').searchParams.get('token')!;
}

afterAll(async()=>db.$disconnect());

describe('P8 accommodation',()=>{
  it('claims every night in one transaction with exclusive departure and itemized total',async()=>{
    const token=await engine.createGuest();
    const hold=await reserveStay(token,{room:'room-jardin',arrival:iso(2),departure:iso(5),guests:2,requestKey:key()});
    const claims=await db.bookingClaim.findMany({where:{holdId:hold.id},orderBy:{startsAt:'asc'}});
    expect(claims.map(c=>c.startsAt.toISOString().slice(0,10))).toEqual([iso(2),iso(3),iso(4)]);
    expect(hold.totalXof).toBe(claims.reduce((s,c)=>s+c.priceXof,0));
    expect(hold.depositXof).toBe(Math.floor((hold.totalXof*30+50)/100));
    expect(hold.multi).toBe(true);
  });

  it('yields zero partial holds when a middle night is sold out and offers alternatives',async()=>{
    const token=await engine.createGuest();
    const before=await snapshot();
    const sold=staySoldOut.dayOffset;
    await expect(reserveStay(token,{room:'room-suite',arrival:iso(sold-1),departure:iso(sold+2),guests:2,requestKey:key()}))
      .rejects.toMatchObject({code:'unavailable'});
    expect(await snapshot()).toEqual(before);
    const view=await stayAvailability({room:'room-suite',arrival:iso(sold-1),departure:iso(sold+2),guests:2});
    expect(view).toMatchObject({status:'sold',sold:[iso(sold)]});
    if(view.status!=='sold')throw new Error();
    expect(view.rooms.find(r=>r.room==='room-jardin')?.available).toBe(true);
    expect(view.shifted.length).toBeGreaterThan(0);
  });

  it('serializes overlapping ranges for the last room and enforces occupancy and price checks',async()=>{
    const [a,b]=await Promise.all([engine.createGuest(),engine.createGuest()]);
    const race=await Promise.allSettled([
      reserveStay(a,{room:'room-suite',arrival:iso(20),departure:iso(23),guests:2,requestKey:key()}),
      reserveStay(b,{room:'room-suite',arrival:iso(22),departure:iso(24),guests:2,requestKey:key()}),
    ]);
    expect(race.filter(r=>r.status==='fulfilled')).toHaveLength(1);
    expect(race.find(r=>r.status==='rejected')).toMatchObject({reason:{code:'unavailable'}});
    await expect(reserveStay(a,{room:'room-jardin',arrival:iso(30),departure:iso(31),guests:3,requestKey:key()}))
      .rejects.toMatchObject({code:'occupancy'});
    await expect(reserveStay(a,{room:'room-jardin',arrival:iso(30),departure:iso(31),guests:1,expectedTotal:1,requestKey:key()}))
      .rejects.toMatchObject({code:'price_changed'});
  });

  it('replaces a stay atomically, keeps the old hold when the new range fails, and reopens nights after expiry',async()=>{
    const token=await engine.createGuest();
    const first=await reserveStay(token,{room:'room-suite',arrival:iso(26),departure:iso(28),guests:1,requestKey:key()});
    const sold=staySoldOut.dayOffset;
    await expect(reserveStay(token,{room:'room-suite',arrival:iso(sold),departure:iso(sold+1),guests:1,requestKey:key()},first.id))
      .rejects.toMatchObject({code:'unavailable'});
    expect((await engine.read(token,first.id)).hold.state).toBe('held');
    const later=new BookingEngine(db,()=>new Date(+first.expiresAt+1));
    expect((await later.read(token,first.id)).hold.state).toBe('expired');
    const other=await engine.createGuest();
    await expect(new BookingEngine(db,()=>new Date(+first.expiresAt+1)).holdClaims(other,{
      variantId:first.variantId,requestKey:key(),totalXof:first.totalXof,details:{},
      claims:(await db.bookingClaim.findMany({where:{holdId:first.id}})).map(({windowId,startsAt,occupiedUntil,units,priceXof})=>
        ({windowId,startsAt,occupiedUntil,units,priceXof})),
    })).resolves.toMatchObject({state:'held'});
  });

  it('records late settlement on an expired multi-night hold without a booking',async()=>{
    const token=await engine.createGuest();
    const hold=await reserveStay(token,{room:'room-jardin',arrival:iso(40),departure:iso(42),guests:1,requestKey:key()});
    const attempt=await engine.startPayment(token,hold.id,{method:'wave',requestKey:'x'});
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    const late=new BookingEngine(db,()=>new Date(+hold.expiresAt+1));
    await late.refreshPayment(token,hold.id,attempt.id);
    await late.refreshPayment(token,hold.id,attempt.id);
    expect(await db.booking.count({where:{holdId:hold.id}})).toBe(0);
    expect(await db.paymentEvent.count({where:{attemptId:attempt.id,kind:'late_settlement'}})).toBe(1);
  });
});

describe('Shared capacity across services',()=>{
  it('lets exactly one of a Beauty hold and an accepted quote claim the same practitioner time',async()=>{
    const window=await db.availabilityWindow.findFirstOrThrow({where:{resource:{key:'salon-demonstration'}},orderBy:{startsAt:'asc'},skip:30});
    const date=window.startsAt.toISOString().slice(0,10);
    const requester=await engine.createGuest();
    const quote=await requestQuote(await guestId(requester),{service:'beauty',locale:'fr',summary:'Mariée, essai et jour J'},'camille@example.test');
    await issueRevision(quote.id,{totalXof:90_000,lines:[{label:'Forfait mariée',amountXof:90_000}],items:await salonItems(date,'10:00',120)});
    const beauty=await engine.createGuest();
    const race=await Promise.allSettled([
      acceptQuote(requester,{guestId:await guestId(requester)},{quoteId:quote.id,revision:1,requestKey:key()}),
      reserveBeauty(beauty,{treatment:'manucure-simple',length:'',windowId:window.id,startsAt:new Date(+window.startsAt+60*60_000).toISOString(),requestKey:key()}),
    ]);
    expect(race.filter(r=>r.status==='fulfilled')).toHaveLength(1);
  });
});

describe('P9 lessons and credits',()=>{
  it('surfaces a recurring conflict, preserves other dates and accepts a chosen replacement',async()=>{
    const {dates}=await lessonAvailability('piano');
    const conflictDay=[...dates].find(([,slots])=>slots.some(s=>!s.available && s.startsAt.endsWith('T15:00:00.000Z')))![0];
    const first=new Date(Date.parse(conflictDay+'T15:00:00Z')-7*day).toISOString();
    const plan=await planSeries('piano',first,4,{});
    expect(plan.map(p=>p.available)).toEqual([true,false,true,true]);
    expect(plan[1]!.suggestions.length).toBeGreaterThan(0);
    const swapped=await planSeries('piano',first,4,{[conflictDay]:plan[1]!.suggestions[0]!});
    expect(swapped.every(p=>p.available)).toBe(true);
    const deferred=await planSeries('piano',first,4,{[conflictDay]:''});
    expect(deferred[1]).toMatchObject({deferred:true});
  });

  it('creates credits only after verified settlement and consumes a credit once under contention',async()=>{
    const token=await engine.createGuest();
    const owner={guestId:await guestId(token)};
    const {dates}=await lessonAvailability('singing');
    const open=[...dates.values()].flat().filter(s=>s.available);
    const hold=await reservePackage(token,{discipline:'singing',mode:'flexible',starts:[open[3]!.startsAt],requestKey:key()});
    expect(hold.totalXof).toBe(44_000);
    expect(await db.lessonEntitlement.count({where:{sourceHoldId:hold.id}})).toBe(0);
    const attempt=await settle(token,hold.id,'orange_money');
    await engine.refreshPayment(token,hold.id,attempt.id);
    const entitlement=await db.lessonEntitlement.findUniqueOrThrow({where:{sourceHoldId:hold.id},include:{uses:true}});
    expect(entitlement).toMatchObject({credits:4});
    expect(entitlement.uses).toHaveLength(1);
    const slots=[open[10]!,open[11]!,open[12]!,open[13]!,open[14]!];
    const retryKey=key();
    const first=await bookWithCredit({sourceHoldId:hold.id},{entitlementId:entitlement.id,windowId:slots[0]!.windowId,startsAt:slots[0]!.startsAt,requestKey:retryKey});
    const again=await bookWithCredit(owner,{entitlementId:entitlement.id,windowId:slots[0]!.windowId,startsAt:slots[0]!.startsAt,requestKey:retryKey});
    expect(again.use.id).toBe(first.use.id);
    const race=await Promise.allSettled(slots.slice(1).map(s=>bookWithCredit(owner,{entitlementId:entitlement.id,windowId:s.windowId,startsAt:s.startsAt,requestKey:key()})));
    expect(race.filter(r=>r.status==='fulfilled')).toHaveLength(2);
    expect(race.filter(r=>r.status==='rejected').map(r=>(r as PromiseRejectedResult).reason.code)).toEqual(['no_credit','no_credit']);
    expect(await db.creditUse.count({where:{entitlementId:entitlement.id}})).toBe(4);
    const stranger=await engine.createGuest();
    await expect(bookWithCredit({guestId:await guestId(stranger)},{entitlementId:entitlement.id,windowId:slots[4]!.windowId,startsAt:slots[4]!.startsAt,requestKey:key()}))
      .rejects.toMatchObject({code:'not_found'});
  });

  it('rejects credit use at the end of validity and a single lesson keeps standard checkout',async()=>{
    const token=await engine.createGuest();
    const {dates}=await lessonAvailability('piano');
    const open=[...dates.values()].flat().filter(s=>s.available);
    const hold=await reservePackage(token,{discipline:'piano',mode:'recurring',starts:[open[0]!.startsAt],requestKey:key()});
    await settle(token,hold.id);
    const entitlement=await db.lessonEntitlement.findUniqueOrThrow({where:{sourceHoldId:hold.id}});
    await db.lessonEntitlement.update({where:{id:entitlement.id},data:{validUntil:new Date(Date.parse(open[5]!.startsAt))}});
    await expect(bookWithCredit({guestId:await guestId(token)},{entitlementId:entitlement.id,windowId:open[6]!.windowId,startsAt:open[6]!.startsAt,requestKey:key()}))
      .rejects.toMatchObject({code:'credit_expired'});
    const single=await reserveLesson(token,{discipline:'piano',windowId:open[7]!.windowId,startsAt:open[7]!.startsAt,requestKey:key()});
    expect(single).toMatchObject({totalXof:15_000,depositXof:4_500,multi:false});
  });
});

describe('P10 quotations',()=>{
  async function sent(email='quote@example.test') {
    const token=await engine.createGuest();
    const owner={guestId:await guestId(token)};
    const quote=await requestQuote(owner.guestId,{service:'stay',locale:'en',summary:'Two rooms for a family reunion'},email);
    return {token,owner,quote};
  }

  it('creates no hold on request or revision, rejects old revisions and is idempotent on acceptance',async()=>{
    const before=await snapshot();
    const {token,owner,quote}=await sent();
    await issueRevision(quote.id,{totalXof:300_000,lines:[{label:'Stay',amountXof:300_000}],items:await roomItems('room-jardin',iso(44),2,2)});
    await issueRevision(quote.id,{totalXof:280_000,lines:[{label:'Stay (revised)',amountXof:280_000}],items:await roomItems('room-jardin',iso(44),2,2)});
    expect(await snapshot()).toEqual(before);
    await expect(acceptQuote(token,owner,{quoteId:quote.id,revision:1,requestKey:key()})).rejects.toMatchObject({code:'quote_superseded'});
    const race=await Promise.all([1,2,3].map(()=>acceptQuote(token,owner,{quoteId:quote.id,revision:2,requestKey:key()})));
    expect(new Set(race.map(r=>r.hold.id)).size).toBe(1);
    expect(race[0]!.hold).toMatchObject({totalXof:280_000,depositXof:84_000});
    expect(await db.bookingClaim.count({where:{holdId:race[0]!.hold.id}})).toBe(2);
    const stranger=await engine.createGuest();
    await expect(acceptQuote(stranger,{guestId:await guestId(stranger)},{quoteId:quote.id,revision:2,requestKey:key()}))
      .rejects.toMatchObject({code:'not_found'});
  });

  it('blocks concurrent deposits on a revised quote when an earlier revision settles late',async()=>{
    const {token,owner,quote}=await sent();
    await issueRevision(quote.id,{totalXof:91_000,lines:[{label:'Original',amountXof:91_000}],
      items:await roomItems('room-jardin',iso(34),1,1)});
    const first=(await acceptQuote(token,owner,{quoteId:quote.id,revision:1,requestKey:key()})).hold;
    const started=await engine.startPayment(token,first.id,{method:'wave',requestKey:key()});
    const later=new BookingEngine(db,()=>new Date(+first.expiresAt+1));
    await later.read(token,first.id);
    await issueRevision(quote.id,{totalXof:97_000,lines:[{label:'Alternative',amountXof:97_000}],
      items:await roomItems('room-suite',iso(35),1,1)});
    const other=await engine.createGuest();
    const guestGrant={grantQuoteId:quote.id};
    const accept=()=>acceptQuote(other,guestGrant,{quoteId:quote.id,revision:2,requestKey:key()});
    await expect(accept()).rejects.toMatchObject({code:'payment_unresolved'});

    // The provider initially reports an unpaid decline, so a new hold can be
    // accepted. A subsequent late settlement must block payment on that hold.
    await db.simulatedPayment.update({where:{transactionId:started.providerReference},data:{status:'declined'}});
    await later.refreshPayment(token,first.id,started.id);
    const revised=(await accept()).hold;
    await db.simulatedPayment.update({where:{transactionId:started.providerReference},data:{status:'settled'}});
    await later.refreshPayment(token,first.id,started.id);
    const before=await snapshot();
    const race=await Promise.allSettled([
      engine.startPayment(other,revised.id,{method:'card',requestKey:key()}),
      engine.startPayment({quoteId:quote.id,...guestGrant},revised.id,{method:'orange_money',requestKey:key()}),
    ]);
    expect(race.map(result=>result.status==='rejected'&&result.reason.code)).toEqual(['payment_unresolved','payment_unresolved']);
    expect(await snapshot()).toEqual(before);
    expect(await db.paymentAttempt.findMany({where:{hold:{quoteRevision:{quoteId:quote.id}}},select:{providerReference:true}}))
      .toEqual([{providerReference:started.providerReference}]);
    expect(await db.paymentEvent.count({where:{attemptId:started.id,kind:'late_settlement'}})).toBe(1);

    const independent=await requestQuote(owner.guestId,{service:'stay',locale:'en',summary:'Independent stay'},'quote@example.test');
    await issueRevision(independent.id,{totalXof:51_000,lines:[{label:'Independent',amountXof:51_000}],
      items:await roomItems('room-jardin',iso(34),1,1)});
    const separate=(await acceptQuote(token,owner,{quoteId:independent.id,revision:1,requestKey:key()})).hold;
    await expect(engine.startPayment(token,separate.id,{method:'card',requestKey:key()})).resolves.toMatchObject({state:'pending'});
  });

  it('reports inventory loss with zero holds and refuses an expired quote',async()=>{
    const {token,owner,quote}=await sent();
    const nights=await roomItems('room-suite',iso(47),2,1);
    await issueRevision(quote.id,{totalXof:150_000,lines:[{label:'Suite',amountXof:150_000}],items:nights});
    const taker=await engine.createGuest();
    await reserveStay(taker,{room:'room-suite',arrival:iso(48),departure:iso(49),guests:1,requestKey:key()});
    const before=await snapshot();
    await expect(acceptQuote(token,owner,{quoteId:quote.id,revision:1,requestKey:key()})).rejects.toMatchObject({code:'unavailable'});
    expect(await snapshot()).toEqual(before);
    const second=await sent();
    await issueRevision(second.quote.id,{totalXof:100_000,validMinutes:1,lines:[{label:'Suite',amountXof:100_000}],items:await roomItems('room-jardin',iso(50),1,1)});
    await db.quoteRevision.updateMany({where:{quoteId:second.quote.id},data:{validUntil:new Date(Date.now()-1)}});
    await expect(acceptQuote(second.token,second.owner,{quoteId:second.quote.id,revision:1,requestKey:key()})).rejects.toMatchObject({code:'quote_expired'});
    expect(await db.quote.findUniqueOrThrow({where:{id:second.quote.id}})).toMatchObject({status:'expired'});
  });

  it('lets the hold deadline govern payment after quote validity and reopens without a duplicate payment',async()=>{
    const {token,owner,quote}=await sent();
    await issueRevision(quote.id,{totalXof:100_000,validMinutes:2,lines:[{label:'Room',amountXof:100_000}],items:await roomItems('room-jardin',iso(52),1,1)});
    const {hold}=await acceptQuote(token,owner,{quoteId:quote.id,revision:1,requestKey:key()});
    const attempt=await engine.startPayment(token,hold.id,{method:'card',requestKey:'p1'});
    // Reopening returns the same hold, and the pending attempt blocks another one.
    const reopened=await acceptQuote(token,owner,{quoteId:quote.id,revision:1,requestKey:key()});
    expect(reopened.hold.id).toBe(hold.id);
    await expect(engine.startPayment(token,hold.id,{method:'wave',requestKey:'p2'})).rejects.toMatchObject({code:'payment_unresolved'});
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    const afterValidity=new BookingEngine(db,()=>new Date(Math.min(+hold.expiresAt-1,Date.now()+3*60_000)));
    await afterValidity.refreshPayment(token,hold.id,attempt.id);
    expect(await db.booking.count({where:{holdId:hold.id}})).toBe(1);
    expect(await db.paymentAttempt.count({where:{holdId:hold.id}})).toBe(1);
  });
});

describe('P11 guest access and account',()=>{
  it('grants access only through a one-time link to the booking address and links once to a matching account',async()=>{
    const token=await engine.createGuest();
    const hold=await reserveStay(token,{room:'room-jardin',arrival:iso(54),departure:iso(55),guests:1,requestKey:key()});
    await db.bookingHold.update({where:{id:hold.id},data:{contactHash:emailHash('sam@example.test')}});
    await settle(token,hold.id);
    const booking=await db.booking.findUniqueOrThrow({where:{holdId:hold.id}});
    const outboxBefore=await db.previewOutbox.count();
    await requestGuestAccess('other@example.test',booking.reference,'fr');
    await requestGuestAccess('sam@example.test','CP-DEMO-NOPE','fr');
    expect(await db.previewOutbox.count()).toBe(outboxBefore);
    await requestGuestAccess('SAM@example.test',booking.reference.toLowerCase(),'fr');
    const link=await lastLink();
    const grant=await consumeLink(link);
    expect(grant.kind).toBe('grant');
    expect(await consumeLink(link)).toEqual({kind:'used'});
    const record=await db.guestGrant.findFirstOrThrow({where:{holdId:hold.id}});
    expect((await customerHold({grant:record},hold.id)).id).toBe(hold.id);
    await expect(customerHold({grant:{...record,holdId:randomUUID()}},hold.id)).rejects.toMatchObject({code:'not_found'});

    await requestSignIn('intruder@example.test','fr','/fr/mon-espace');
    const intruder=await consumeLink(await lastLink());
    if(intruder.kind!=='session')throw new Error();
    const intruderAccount=await db.customerAccount.findUniqueOrThrow({where:{emailHash:emailHash('intruder@example.test')}});
    expect(await linkGrantToAccount(intruderAccount.id,record)).toBe('mismatch');
    await expect(customerHold({accountId:intruderAccount.id},hold.id)).rejects.toMatchObject({code:'not_found'});

    await requestSignIn('sam@example.test','fr','/fr/mon-espace');
    await consumeLink(await lastLink());
    const account=await db.customerAccount.findUniqueOrThrow({where:{emailHash:emailHash('sam@example.test')}});
    const results=await Promise.all([linkGrantToAccount(account.id,record),linkGrantToAccount(account.id,record)]);
    expect(results.sort()).toEqual(['already','linked']);
    expect((await customerHold({accountId:account.id},hold.id)).accountId).toBe(account.id);
  });

  it('expires links and gates change, cancellation and refund-review requests by policy',async()=>{
    await requestSignIn('late@example.test','en','/en/my-bookings');
    const link=await lastLink();
    await db.accessToken.updateMany({where:{usedAt:null,purpose:'sign_in'},data:{expiresAt:new Date(Date.now()-1)}});
    expect(await consumeLink(link)).toEqual({kind:'expired'});
    expect(await consumeLink('0'.repeat(64))).toEqual({kind:'invalid'});

    const token=await engine.createGuest();
    const soon=await reserveStay(token,{room:'room-jardin',arrival:iso(0),departure:iso(1),guests:1,requestKey:key()});
    const far=await reserveStay(token,{room:'room-jardin',arrival:iso(56),departure:iso(57),guests:1,requestKey:key()});
    for(const hold of [soon,far]){
      await db.bookingHold.update({where:{id:hold.id},data:{contactHash:emailHash('req@example.test')}});
      await settle(token,hold.id);
    }
    const ownerFor=(holdId:string)=>({grant:{holdId,quoteId:null,emailHash:emailHash('req@example.test')}});
    expect(await submitRequest(ownerFor(soon.id),soon.id,'cancel')).toMatchObject({status:'refused',reason:'inside_cutoff'});
    expect(await submitRequest(ownerFor(far.id),far.id,'refund_review')).toMatchObject({status:'refused'});
    const cancel=await submitRequest(ownerFor(far.id),far.id,'cancel');
    expect(cancel).toMatchObject({status:'received'});
    expect((await submitRequest(ownerFor(far.id),far.id,'cancel')).id).toBe(cancel.id);
    expect(await submitRequest(ownerFor(far.id),far.id,'refund_review')).toMatchObject({status:'received'});
    // A request records intent only. The booking and payment are unchanged.
    expect(await db.bookingHold.findUniqueOrThrow({where:{id:far.id}})).toMatchObject({state:'confirmed'});
    await expect(submitRequest(ownerFor(far.id),soon.id,'change')).rejects.toMatchObject({code:'not_found'});
  });
});
