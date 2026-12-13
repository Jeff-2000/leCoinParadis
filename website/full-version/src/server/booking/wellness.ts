import {z} from 'zod';
import {wellnessPilotOffer,wellnessStartMinutes} from '../../content/wellness-booking';
import {BookingError,parseInput} from './policy';
import {restaurantDb,restaurantEnabled} from './restaurant';
import {appointmentAvailability,reserveAppointment} from './appointment';

const request=z.strictObject({
  treatment:z.string().min(1).max(100),
  windowId:z.uuid(),
  startsAt:z.iso.datetime(),
  requestKey:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
});

export function wellnessEnabled() {
  return process.env.CP_WELLNESS_REVIEW==='1' && restaurantEnabled();
}

async function eligibleVariant(slug:string) {
  if(!wellnessEnabled() || !wellnessPilotOffer(slug))throw new BookingError('not_found');
  const variant=await restaurantDb().bookingVariant.findUnique({
    where:{key:'wellness-'+slug,service:{kind:'wellness'}},
  });
  if(!variant?.durationMinutes)throw new BookingError('not_found');
  return {...variant,durationMinutes:variant.durationMinutes};
}

export async function wellnessAvailability(slug:string,excludeId?:string) {
  return appointmentAvailability(await eligibleVariant(slug),wellnessStartMinutes,excludeId);
}

export async function reserveWellness(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(request,input);
  return reserveAppointment(token,details,await eligibleVariant(details.treatment),wellnessStartMinutes,currentHoldId);
}

export async function wellnessSelection(variantId:string) {
  const variant=await restaurantDb().bookingVariant.findUnique({
    where:{id:variantId,service:{kind:'wellness'}},select:{key:true},
  });
  const item=variant && wellnessPilotOffer(variant.key.slice('wellness-'.length));
  if(!item)throw new BookingError('not_found');
  return {item,length:''};
}
