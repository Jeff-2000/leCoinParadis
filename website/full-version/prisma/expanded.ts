import {PrismaClient} from '@prisma/client';
import {randomBytes} from 'node:crypto';
import {disciplines,lessonBuffer,lessonConflict,lessonFixtures,lessonMinutes,lessonShift,
  staySoldOut,stayLimits,stayRooms} from '../src/content/expanded-fixtures.ts';

// Private Phases 8-11 fixtures. Run only in a disposable test or review cluster.
const db=new PrismaClient();
const day=86_400_000;
const anchor=new Date();
anchor.setUTCHours(0,0,0,0);
const tomorrow=+anchor+day;

try {
  await db.$transaction(async tx=>{
    const block=await tx.bookingGuest.create({data:{tokenHash:randomBytes(32).toString('hex')}});
    const fixtureHold={guestId:block.id,currency:'XOF',depositPercent:30,rounding:'half-up',
      policyVersion:'fixture-blackout',totalXof:100,depositXof:30,balanceXof:70,requestedAt:anchor};

    const stay=await tx.bookingService.create({data:{key:'stay-rooms',kind:'stay'}});
    for(const room of stayRooms){
      const resource=await tx.bookingResource.create({data:{key:room.key,kind:'room',capacity:room.units}});
      const variant=await tx.bookingVariant.create({data:{key:'stay-'+room.key,serviceId:stay.id,
        resourceKind:'room',priceBasis:'per_night',priceXof:room.weekdayXof,maxGuests:room.maxGuests}});
      // A night window runs from check-in on its date to check-out on the next day.
      const windows=await tx.availabilityWindow.createManyAndReturn({data:Array.from({length:stayLimits.horizonDays},(_,i)=>{
        const date=new Date(tomorrow+i*day);
        const weekend=[5,6].includes(date.getUTCDay());
        return {resourceId:resource.id,startsAt:new Date(+date+stayLimits.checkInHour*3_600_000),
          endsAt:new Date(+date+day+stayLimits.checkOutHour*3_600_000),
          priceXof:weekend?room.weekendXof:room.weekdayXof};
      })});
      if(room.key===staySoldOut.room){
        const night=windows[staySoldOut.dayOffset]!;
        await tx.bookingHold.create({data:{...fixtureHold,windowId:night.id,variantId:variant.id,
          requestKey:'blackout-'+night.id,state:'confirmed',expiresAt:night.startsAt,startsAt:night.startsAt,
          serviceEndsAt:night.endsAt,occupiedUntil:night.endsAt,units:room.units,holdMinutes:1}});
      }
    }

    const lessons=await tx.bookingService.create({data:{key:'lessons',kind:'lesson'}});
    for(const discipline of disciplines){
      const fixture=lessonFixtures[discipline];
      const resource=await tx.bookingResource.create({data:{key:fixture.resource,kind:'staff',capacity:1}});
      const single=await tx.bookingVariant.create({data:{key:'lesson-'+discipline+'-single',serviceId:lessons.id,
        resourceKind:'staff',priceBasis:'fixed',priceXof:fixture.singleXof,durationMinutes:lessonMinutes,bufferMinutes:lessonBuffer}});
      await tx.bookingVariant.create({data:{key:'lesson-'+discipline+'-package',serviceId:lessons.id,
        resourceKind:'staff',priceBasis:'package',priceXof:fixture.package.priceXof,durationMinutes:lessonMinutes,
        bufferMinutes:lessonBuffer,sessions:fixture.package.sessions,validityDays:fixture.package.validityDays}});
      const windows=await tx.availabilityWindow.createManyAndReturn({data:Array.from({length:lessonShift.days},(_,i)=>{
        const startsAt=new Date(tomorrow+i*day+lessonShift.startHour*3_600_000);
        return {resourceId:resource.id,startsAt,endsAt:new Date(+startsAt+lessonShift.hours*3_600_000)};
      })});
      if(discipline===lessonConflict.discipline){
        const window=windows[lessonConflict.dayOffset]!;
        const startsAt=new Date(+window.startsAt+lessonConflict.startMinute*60_000);
        const end=new Date(+startsAt+(lessonMinutes+lessonBuffer)*60_000);
        await tx.bookingHold.create({data:{...fixtureHold,windowId:window.id,variantId:single.id,
          requestKey:'blackout-'+window.id,state:'confirmed',expiresAt:startsAt,startsAt,
          serviceEndsAt:end,occupiedUntil:end,units:1,holdMinutes:1}});
      }
    }

    const quotes=await tx.bookingService.create({data:{key:'quotes',kind:'quote'}});
    await tx.bookingVariant.create({data:{key:'quote-custom',serviceId:quotes.id,
      resourceKind:'staff',priceBasis:'quoted',priceXof:1}});
  });
  console.log('Seeded fictional rooms, teachers, packages and the quotation variant.');
} finally {
  await db.$disconnect();
}
