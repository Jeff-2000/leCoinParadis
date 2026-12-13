import {randomUUID} from 'node:crypto';
import {afterAll,expect,it,vi} from 'vitest';
import {BookingEngine} from '../../src/server/booking/engine';
import {reserveBeauty,beautyAvailability} from '../../src/server/booking/beauty';
import {reserveWellness,wellnessAvailability} from '../../src/server/booking/wellness';
import {restaurantDb,restaurantEngine} from '../../src/server/booking/restaurant';

const db=restaurantDb();
const engine=restaurantEngine();
const massage='massage-relaxant';
const nails='manucure-simple';

async function slot(skip:number,offset=0) {
  const window=await db.availabilityWindow.findFirstOrThrow({
    where:{resource:{key:'salon-demonstration'}},orderBy:{startsAt:'asc'},skip,
  });
  return {windowId:window.id,startsAt:new Date(+window.startsAt+offset*60_000).toISOString(),requestKey:randomUUID()};
}

afterAll(async()=>db.$disconnect());

it('serializes simultaneous Beauty and Wellness claims for the same practitioner',async()=>{
  const at=await slot(20);
  const [beauty,wellness]=await Promise.all([engine.createGuest(),engine.createGuest()]);
  const race=await Promise.allSettled([
    reserveBeauty(beauty,{...at,treatment:nails,length:''}),
    reserveWellness(wellness,{...at,treatment:massage,requestKey:randomUUID()}),
  ]);
  expect(race.filter(result=>result.status==='fulfilled')).toHaveLength(1);
  expect(race.find(result=>result.status==='rejected')).toMatchObject({reason:{code:'unavailable'}});
  expect(await db.bookingHold.count({where:{windowId:at.windowId,state:'held'}})).toBe(1);
});

it('shares availability in both directions and permits the exact end of the prior buffer',async()=>{
  const at=await slot(21);
  const wellness=await engine.createGuest();
  const first=await reserveWellness(wellness,{...at,treatment:'massage-tonique'});
  expect(+first.serviceEndsAt-+first.startsAt).toBe(40*60_000);
  expect(+first.occupiedUntil-+first.serviceEndsAt).toBe(20*60_000);
  const date=at.startsAt.slice(0,10);
  const salon=await beautyAvailability(nails,'');
  expect(salon.dates.get(date)?.find(item=>item.startsAt===at.startsAt)?.available).toBe(false);
  const adjacent=await reserveBeauty(await engine.createGuest(),{...await slot(21,60),treatment:nails,length:''});
  expect(adjacent.startsAt).toEqual(first.occupiedUntil);
  const spa=await wellnessAvailability(massage);
  const slots=spa.dates.get(date);
  expect(slots?.find(item=>item.startsAt===adjacent.startsAt.toISOString())?.available).toBe(false);
  // A 10:45 slot would run into the existing 11:00 Beauty buffer window.
  await expect(reserveWellness(wellness,{...await slot(21,45),treatment:massage},first.id)).rejects.toThrow('unavailable');
  expect((await engine.read(wellness,first.id)).hold.state).toBe('held');
});

it('blocks out-of-pilot offers and rejects reservations while the flag is off',async()=>{
  const at=await slot(22);
  const token=await engine.createGuest();
  const before=await db.bookingHold.count({where:{windowId:at.windowId}});
  for(const treatment of ['massage-4-mains','acces-jacuzzi']){
    await expect(reserveWellness(token,{...at,treatment})).rejects.toThrow('not_found');
  }
  vi.stubEnv('CP_WELLNESS_REVIEW','0');
  try {
    await expect(wellnessAvailability(massage)).rejects.toThrow('not_found');
    await expect(reserveWellness(token,{...at,treatment:massage})).rejects.toThrow('not_found');
  } finally {
    vi.unstubAllEnvs();
  }
  expect(await db.bookingHold.count({where:{windowId:at.windowId}})).toBe(before);
});

it('retains late simulated payment evidence and blocks extra attempts on a replacement hold',async()=>{
  const at=await slot(23);
  const guest=await engine.createGuest();
  const hold=await reserveWellness(guest,{...at,treatment:massage});
  expect(hold).toMatchObject({totalXof:18000,depositXof:5400,balanceXof:12600});
  const attempt=await engine.startPayment(guest,hold.id,{method:'wave',requestKey:'original'});
  const providerCount=await db.simulatedPayment.count();
  await expect(reserveWellness(guest,{...await slot(23,105),treatment:massage},hold.id)).rejects.toThrow('payment_unresolved');
  const expired=new BookingEngine(db,()=>new Date(+hold.expiresAt+1));
  await db.simulatedPayment.update({where:{transactionId:attempt.providerReference},data:{status:'settled'}});
  await expired.refreshPayment(guest,hold.id,attempt.id);
  await expired.refreshPayment(guest,hold.id,attempt.id);
  const replacement=await reserveWellness(guest,{...at,treatment:massage,requestKey:randomUUID()});
  const retries=await Promise.allSettled(['card','orange_money'].map((method,index)=>
    engine.startPayment(guest,replacement.id,{method,requestKey:'retry-'+index})));
  expect(retries.every(result=>result.status==='rejected' && result.reason.code==='payment_unresolved')).toBe(true);
  const original=await engine.read(guest,hold.id);
  expect(original.attempts[0]).toMatchObject({providerReference:attempt.providerReference,events:expect.arrayContaining([{kind:'late_settlement'}])});
  expect(await db.paymentAttempt.count({where:{holdId:{in:[hold.id,replacement.id]}}})).toBe(1);
  expect(await db.simulatedPayment.count()).toBe(providerCount);
  expect(await db.booking.count({where:{holdId:{in:[hold.id,replacement.id]}}})).toBe(0);
});
