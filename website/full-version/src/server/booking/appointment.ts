import type {BookingVariant} from '@prisma/client';
import {BookingError} from './policy';
import {restaurantDb,restaurantEngine} from './restaurant';
import {appointmentResource} from '../../content/appointment-fixture';

type AppointmentVariant = BookingVariant & {durationMinutes:number};
type AppointmentRequest = {windowId:string;startsAt:string;requestKey:string};
const minute=60_000;

export async function appointmentAvailability(variant:AppointmentVariant, startMinutes:readonly number[], excludeId?:string) {
  const db=restaurantDb();
  const now=new Date();
  const duration=(variant.durationMinutes+variant.bufferMinutes)*minute;
  const [windows,allocated]=await db.$transaction([
    db.availabilityWindow.findMany({
      where:{resource:{key:appointmentResource},endsAt:{gt:now}},orderBy:{startsAt:'asc'},
    }),
    db.bookingHold.findMany({
      where:{
        id:excludeId?{not:excludeId}:undefined,
        window:{resource:{key:appointmentResource}},occupiedUntil:{gt:now},
        OR:[{state:'confirmed'},{state:'held',expiresAt:{gt:now}}],
      },
      select:{startsAt:true,occupiedUntil:true},
    }),
  ]);
  const dates=new Map<string,{windowId:string;startsAt:string;available:boolean}[]>();
  for(const window of windows){
    const date=window.startsAt.toISOString().slice(0,10);
    const slots=dates.get(date)??[];
    for(const offset of startMinutes){
      const start=+window.startsAt+offset*minute;
      if(start<=+now || start+duration>+window.endsAt)continue;
      const available=!allocated.some(other=>+other.startsAt<start+duration && +other.occupiedUntil>start);
      slots.push({windowId:window.id,startsAt:new Date(start).toISOString(),available});
    }
    dates.set(date,slots);
  }
  return {variant,dates};
}

export async function reserveAppointment(token:string,details:AppointmentRequest,variant:AppointmentVariant,startMinutes:readonly number[],currentHoldId?:string) {
  const window=await restaurantDb().availabilityWindow.findFirst({
    where:{id:details.windowId,resource:{key:appointmentResource,kind:'staff',capacity:1}},
  });
  if(!window)throw new BookingError('not_found');
  const startsAt=new Date(details.startsAt);
  if(!startMinutes.some(offset=>+startsAt===+window.startsAt+offset*minute))
    throw new BookingError('unavailable');
  return restaurantEngine().hold(token,{
    windowId:window.id,variantId:variant.id,startsAt,quantity:1,requestKey:details.requestKey,
  },{currentHoldId});
}
