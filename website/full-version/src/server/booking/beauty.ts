import {z} from 'zod';
import {beautyOffer,beautyStartMinutes,beautyVariantKey,isCustomBeauty,beautyOptions} from '../../content/beauty-booking';
import {BookingError,parseInput} from './policy';
import {restaurantDb} from './restaurant';
import {appointmentAvailability,reserveAppointment} from './appointment';

const request=z.strictObject({
  treatment:z.string().min(1).max(100), length:z.enum(['','C','M','L']),
  windowId:z.uuid(), startsAt:z.iso.datetime(),
  requestKey:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
});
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
  return appointmentAvailability(await eligibleVariant(slug,length),beautyStartMinutes,excludeId);
}

export async function reserveBeauty(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(request,input);
  return reserveAppointment(token,details,await eligibleVariant(details.treatment,details.length),beautyStartMinutes,currentHoldId);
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
