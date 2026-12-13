import {z} from 'zod';
import {stayLimits,stayRoom,stayRooms} from '../../content/expanded-fixtures';
import {day,expandedDb,isoDay,validIsoDay} from './expanded';
import {occupancy} from './inventory';
import {BookingError,parseInput} from './policy';
import {restaurantEngine} from './restaurant';

const roomKeys=stayRooms.map(room=>room.key) as [string,...string[]];
const request=z.strictObject({
  room:z.enum(roomKeys),arrival:z.string(),departure:z.string(),
  guests:z.number().int().min(1).max(20),expectedTotal:z.number().int().nonnegative().optional(),
  requestKey:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
});

export type StayNight={date:string;windowId:string|null;priceXof:number;available:boolean};

// Departure is exclusive: a stay from the 18th to the 21st occupies three nights.
export function stayDates(arrival:string,departure:string) {
  if(!validIsoDay(arrival)||!validIsoDay(departure))return null;
  const start=Date.parse(arrival+'T00:00:00Z'),end=Date.parse(departure+'T00:00:00Z');
  const nights=(end-start)/day;
  if(!Number.isInteger(nights)||nights<1)return null;
  return Array.from({length:nights},(_,i)=>isoDay(new Date(start+i*day)));
}

export async function stayNights(roomKey:string,dates:string[],excludeId?:string):Promise<StayNight[]> {
  const room=stayRoom(roomKey);
  if(!room||!dates.length)return [];
  const db=expandedDb();
  const now=new Date();
  const first=Date.parse(dates[0]+'T00:00:00Z'),last=Date.parse(dates.at(-1)+'T00:00:00Z')+day;
  const [windows,used]=await db.$transaction(async tx=>[
    await tx.availabilityWindow.findMany({where:{resource:{key:room.key},startsAt:{gte:new Date(first),lt:new Date(last)}}}),
    await occupancy(tx,room.key,now,excludeId),
  ] as const);
  return dates.map(date=>{
    const window=windows.find(item=>isoDay(item.startsAt)===date);
    if(!window||window.startsAt<=now)return {date,windowId:null,priceXof:0,available:false};
    const taken=used.filter(item=>item.windowId===window.id).reduce((sum,item)=>sum+item.units,0);
    return {date,windowId:window.id,priceXof:window.priceXof??room.weekdayXof,available:taken<room.units};
  });
}

export type StayQuoteView=Awaited<ReturnType<typeof stayAvailability>>;

// Itemized server total and alternatives. Display only; reservation rechecks under locks.
export async function stayAvailability(input:{room:string;arrival:string;departure:string;guests:number},excludeId?:string) {
  const dates=stayDates(input.arrival,input.departure);
  const room=stayRoom(input.room);
  if(!dates||!room)return {status:'invalid' as const};
  const today=isoDay(new Date());
  if(dates[0]!<=today)return {status:'invalid' as const};
  if(dates.length>stayLimits.maxNights)return {status:'too_long' as const,nights:dates.length};
  const fits=input.guests<=room.maxGuests;
  const nights=await stayNights(room.key,dates,excludeId);
  const totalXof=nights.reduce((sum,night)=>sum+night.priceXof,0);
  const sold=nights.filter(night=>!night.available).map(night=>night.date);
  const rooms=await Promise.all(stayRooms.filter(other=>other.key!==room.key).map(async other=>{
    const list=await stayNights(other.key,dates,excludeId);
    return {room:other.key,fits:input.guests<=other.maxGuests,available:list.every(n=>n.available),
      totalXof:list.reduce((sum,n)=>sum+n.priceXof,0)};
  }));
  const shifted=[];
  if(sold.length){
    for(const shift of [1,-1,2,-2,3,-3,7]){
      const start=Date.parse(input.arrival+'T00:00:00Z')+shift*day;
      if(isoDay(new Date(start))<=today)continue;
      const moved=dates.map((_,i)=>isoDay(new Date(start+i*day)));
      const list=await stayNights(room.key,moved,excludeId);
      if(list.every(n=>n.available)){
        shifted.push({arrival:moved[0]!,departure:isoDay(new Date(start+dates.length*day)),
          totalXof:list.reduce((sum,n)=>sum+n.priceXof,0)});
      }
      if(shifted.length===2)break;
    }
  }
  return {status:sold.length?'sold' as const:fits?'available' as const:'occupancy' as const,
    room:room.key,nights,totalXof,sold,fits,rooms,shifted};
}

export async function reserveStay(token:string,input:unknown,currentHoldId?:string) {
  const details=parseInput(request,input);
  const room=stayRoom(details.room)!;
  const dates=stayDates(details.arrival,details.departure);
  if(!dates||dates.length>stayLimits.maxNights)throw new BookingError('invalid_request');
  if(details.guests>room.maxGuests)throw new BookingError('occupancy');
  const db=expandedDb();
  const variant=await db.bookingVariant.findUnique({where:{key:'stay-'+room.key}});
  if(!variant)throw new BookingError('not_found');
  const first=Date.parse(dates[0]+'T00:00:00Z'),last=Date.parse(dates.at(-1)+'T00:00:00Z')+day;
  const windows=await db.availabilityWindow.findMany({
    where:{resource:{key:room.key},startsAt:{gte:new Date(first),lt:new Date(last)}},orderBy:{startsAt:'asc'},
  });
  const claims=dates.map(date=>{
    const window=windows.find(item=>isoDay(item.startsAt)===date);
    if(!window)throw new BookingError('unavailable');
    return {windowId:window.id,startsAt:window.startsAt,occupiedUntil:window.endsAt,units:1,
      priceXof:window.priceXof??room.weekdayXof};
  });
  const totalXof=claims.reduce((sum,claim)=>sum+claim.priceXof,0);
  // The guest saw a different total. Show the new amount instead of holding silently.
  if(details.expectedTotal!==undefined && details.expectedTotal!==totalXof)throw new BookingError('price_changed');
  return restaurantEngine().holdClaims(token,{
    variantId:variant.id,requestKey:details.requestKey,claims,totalXof,
    details:{kind:'stay',room:room.key,arrival:details.arrival,departure:details.departure,guests:details.guests,
      nights:claims.map((claim,i)=>({date:dates[i]!,priceXof:claim.priceXof}))},
  },{currentHoldId});
}
