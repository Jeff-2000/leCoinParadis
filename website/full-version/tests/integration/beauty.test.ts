import {randomUUID} from 'node:crypto';
import {afterAll,describe,expect,it} from 'vitest';
import {BookingEngine} from '../../src/server/booking/engine';
import {beautyAvailability,reserveBeauty} from '../../src/server/booking/beauty';
import {restaurantDb,restaurantEngine} from '../../src/server/booking/restaurant';

const db=restaurantDb();
const engine=restaurantEngine();
const hair='balayage-soin-coiffage';
const nails='manucure-simple';

async function windowAt(skip:number) {
  return db.availabilityWindow.findFirstOrThrow({
    where:{resource:{key:'salon-demonstration'}},orderBy:{startsAt:'asc'},skip,
  });
}

function request(window:Awaited<ReturnType<typeof windowAt>>,offset:number,treatment=hair,length='C'){
  return {
    treatment,length,windowId:window.id,
    startsAt:new Date(+window.startsAt+offset*60_000).toISOString(),requestKey:randomUUID(),
  };
}

afterAll(async()=>db.$disconnect());

describe('Beauty availability and holds',()=>{
  it('serializes overlapping requests across treatments and admits adjacent intervals',async()=>{
    const window=await windowAt(0);
    const [hairGuest,nailGuest]=await Promise.all([engine.createGuest(),engine.createGuest()]);
    const race=await Promise.allSettled([
      reserveBeauty(hairGuest,request(window,0)),
      reserveBeauty(nailGuest,request(window,60,nails,'')),
    ]);
    expect(race.filter(result=>result.status==='fulfilled')).toHaveLength(1);
    expect(race.find(result=>result.status==='rejected')).toMatchObject({reason:{code:'unavailable'}});
    const manicureGuest=await engine.createGuest();
    const neighbor=await reserveBeauty(manicureGuest,request(window,race[0]?.status==='fulfilled'?105:180,nails,''));
    expect(+neighbor.occupiedUntil-+neighbor.startsAt).toBe(60*60_000);
    expect(neighbor).toMatchObject({totalXof:12505,depositXof:3752,balanceXof:8753});
    const adjacentWindow=await windowAt(4);
    const first=await reserveBeauty(await engine.createGuest(),request(adjacentWindow,0,nails,''));
    const next=await reserveBeauty(await engine.createGuest(),request(adjacentWindow,60,nails,''));
    expect(next.startsAt).toEqual(first.occupiedUntil);
  });

  it('keeps an identical hold and atomically edits start or variant in the same shift',async()=>{
    const window=await windowAt(1);
    const guest=await engine.createGuest();
    const hold=await reserveBeauty(guest,request(window,0));
    const same=await reserveBeauty(guest,request(window,0),hold.id);
    expect(same.id).toBe(hold.id);
    expect(same.expiresAt).toEqual(hold.expiresAt);
    const later=await reserveBeauty(guest,request(window,105),hold.id);
    expect(later.id).not.toBe(hold.id);
    expect(+later.startsAt).toBe(+window.startsAt+105*60_000);
    const changed=await reserveBeauty(guest,request(window,105,hair,'M'),later.id);
    expect(changed.variantId).not.toBe(later.variantId);
    expect(changed.totalXof).toBe(45000);
    expect((await engine.read(guest,hold.id)).hold.state).toBe('released');
    expect((await engine.read(guest,later.id)).hold.state).toBe('released');

    const peer=await engine.createGuest();
    await reserveBeauty(peer,request(window,330,nails,''));
    await expect(reserveBeauty(guest,request(window,330),changed.id)).rejects.toThrow('unavailable');
    expect((await engine.read(guest,changed.id)).hold.state).toBe('held');

    const availability=await beautyAvailability(hair,'M',changed.id);
    const slots=availability.dates.get(window.startsAt.toISOString().slice(0,10));
    expect(slots?.find(slot=>slot.startsAt===changed.startsAt.toISOString())?.available).toBe(true);
  });

  it('keeps uncertain and late money tied to the original appointment',async()=>{
    const window=await windowAt(2);
    const guest=await engine.createGuest();
    const hold=await reserveBeauty(guest,request(window,0));
    const attempt=await engine.startPayment(guest,hold.id,{method:'wave',requestKey:'first'});
    await expect(reserveBeauty(guest,request(window,105),hold.id)).rejects.toThrow('payment_unresolved');
    const afterExpiry=new BookingEngine(db,()=>new Date(+hold.expiresAt+1));
    await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
    await afterExpiry.refreshPayment(guest,hold.id,attempt.id);
    const view=await engine.read(guest,hold.id);
    expect(view.booking).toBeNull();
    expect(view.attempts[0]).toMatchObject({providerReference:attempt.providerReference,events:expect.arrayContaining([
      {kind:'late_settlement'},
    ])});
    const providerCount=await db.simulatedPayment.count();
    const replacement=await reserveBeauty(guest,request(window,0));
    await expect(engine.startPayment(guest,replacement.id,{method:'card',requestKey:'retry'})).rejects.toThrow('payment_unresolved');
    expect(await db.paymentAttempt.count({where:{holdId:{in:[hold.id,replacement.id]}}})).toBe(1);
    expect(await db.simulatedPayment.count()).toBe(providerCount);
    expect(await db.booking.count({where:{holdId:{in:[hold.id,replacement.id]}}})).toBe(0);
  });
});
