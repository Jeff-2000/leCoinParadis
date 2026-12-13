import {z} from 'zod';
import {beautyOffer,beautyStation,beautyStartMinutes,beautyVariantKey,isCustomBeauty,beautyOptions} from '../../content/beauty-booking';
import {BookingError,parseInput} from './policy';
import {restaurantDb,restaurantEngine} from './restaurant';

const request=z.strictObject({
  treatment:z.string().min(1).max(100), length:z.enum(['','C','M','L']),
  windowId:z.uuid(), startsAt:z.iso.datetime(),
  requestKey:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
});
const minute=60_000;

async function eligibleVariant(slug:string,length:string) {
  const item=beautyOffer(slug);
  if(!item || isCustomBeauty(item,length) || !beautyOptions(slug).some(option=>option.length===length))
    throw new BookingError('not_found');
  const variant=await restaurantDb().bookingVariant.findUnique({
    where:{key:beautyVariantKey(slug,length),service:{key:'salon-'+slug,kind:'beauty'}},
  });
  if(!variant?.durationMinutes)throw new BookingError('not_found');
  return {...variant,durationMinutes:variant.durationMinutes};
}

export async function beautyAvailability(slug:string,length:string,excludeId?:string) {
  const variant=await eligibleVariant(slug,length);
  const db=restaurantDb();
  const now=new Date();
  const duration=(variant.durationMinutes+variant.bufferMinutes)*minute;
  const [windows,allocated]=await db.$transaction([
    db.availabilityWindow.findMany({
      where:{resource:{key:beautyStation},endsAt:{gt:now}},orderBy:{startsAt:'asc'},
    }),
    db.bookingHold.findMany({
      where:{
        id:excludeId?{not:excludeId}:undefined,
        window:{resource:{key:beautyStation}},occupiedUntil:{gt:now},
        OR:[{state:'confirmed'},{state:'held',expiresAt:{gt:now}}],
      },
      select:{startsAt:true,occupiedUntil:true},
    }),
  ]);
  const dates=new Map<string,{windowId:string;startsAt:string;available:boolean}[]>();
  for(const window of windows){
    const date=window.startsAt.toISOString().slice(0,10);
    const slots=dates.get(date)??[];
    for(const offset of beautyStartMinutes){
      const start=+window.startsAt+offset*minute;
      if(start<=+now || start+duration>+window.endsAt)continue;
      const available=!allocated.some(other=>+other.startsAt<start+duration && +other.occupiedUntil>start);
      slots.push({windowId:window.id,startsAt:new Date(start).toISOString(),available});
    }
    dates.set(date,slots);
  }
  return {variant,dates};
}

export async function reserveBeauty(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(request,input);
  const variant=await eligibleVariant(details.treatment,details.length);
  const window=await restaurantDb().availabilityWindow.findFirst({
    where:{id:details.windowId,resource:{key:beautyStation,kind:'staff',capacity:1}},
  });
  if(!window)throw new BookingError('not_found');
  const startsAt=new Date(details.startsAt);
  if(!beautyStartMinutes.some(offset=>+startsAt===+window.startsAt+offset*minute))
    throw new BookingError('unavailable');
  return restaurantEngine().hold(token,{
    windowId:window.id,variantId:variant.id,startsAt,quantity:1,requestKey:details.requestKey,
  },{currentHoldId});
}

export async function beautySelection(variantId:string) {
  const variant=await restaurantDb().bookingVariant.findUniqueOrThrow({
    where:{id:variantId},select:{key:true,service:{select:{key:true}}},
  });
  const slug=variant.service.key.replace(/^salon-/,'');
  const length=beautyOptions(slug).find(option=>beautyVariantKey(slug,option.length)===variant.key)?.length;
  const item=beautyOffer(slug);
  if(!item || length===undefined)throw new BookingError('not_found');
  return {item,length};
}
