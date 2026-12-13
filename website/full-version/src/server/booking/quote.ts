import {randomBytes} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {z} from 'zod';
import {quoteDefaults,stayRoom} from '../../content/expanded-fixtures';
import {deliver,emailHash,issueQuoteLink,linkPath} from '../account/access';
import {day,expandedDb} from './expanded';
import {BookingError,parseInput} from './policy';
import {restaurantEngine} from './restaurant';

export const quoteServices=['beauty','wellness','stay','restaurant','lesson','other'] as const;
export type QuoteService=typeof quoteServices[number];
export type QuoteItem={resourceKey:string;windowId:string;startsAt:string;occupiedUntil:string;units:number;label:string};
export type QuoteLine={label:string;amountXof:number};
export type QuoteOwner={guestId?:string|null;accountId?:string|null;grantQuoteId?:string|null};

const reference=()=>'CP-DEVIS-'+randomBytes(3).toString('hex').toUpperCase();
const requestShape=z.strictObject({
  service:z.enum(quoteServices),email:z.string(),locale:z.enum(['fr','en']),
  summary:z.string().trim().min(5).max(600),preferredDate:z.string().max(10).optional(),
  context:z.string().max(200).optional(),
});

// A request records intent only. It creates no hold and no payment.
export async function requestQuote(guestId:string,input:unknown,email:string,accountId?:string|null) {
  const data=parseInput(requestShape,{...(input as object),email});
  const db=expandedDb();
  return db.$transaction(async tx=>{
    const quote=await tx.quote.create({data:{reference:reference(),guestId,accountId:accountId??null,
      contactHash:emailHash(email),service:data.service,locale:data.locale,
      request:{summary:data.summary,preferredDate:data.preferredDate??null,context:data.context??null}}});
    const fr=data.locale==='fr';
    await deliver(tx,{kind:'quote_request',email,locale:data.locale,
      subject:(fr?'Demande de devis reçue · ':'Quote request received · ')+quote.reference,
      body:fr?'Aucun créneau n’est bloqué. L’équipe prépare une proposition.':'No time is held. The team is preparing a proposal.'});
    return quote;
  });
}

export function canSee(quote:{id:string;guestId:string;accountId:string|null},owner:QuoteOwner) {
  return Boolean((owner.guestId&&quote.guestId===owner.guestId)||(owner.accountId&&quote.accountId===owner.accountId)||
    owner.grantQuoteId===quote.id);
}

const revisionShape=z.strictObject({
  totalXof:z.number().int().positive().max(100_000_000),
  validDays:z.number().int().min(0).max(30).default(quoteDefaults.validityDays),
  validMinutes:z.number().int().min(1).max(60*24*30).optional(),
  lines:z.array(z.strictObject({label:z.string().min(1).max(120),amountXof:z.number().int().min(0)})).min(1).max(12),
  items:z.array(z.strictObject({resourceKey:z.string(),windowId:z.uuid(),startsAt:z.iso.datetime(),
    occupiedUntil:z.iso.datetime(),units:z.number().int().positive().max(50),label:z.string().max(120)})).min(1).max(30),
  note:z.string().max(400).optional(),
});

// Private harness only. Sending or revising supersedes earlier revisions and holds nothing.
export async function issueRevision(quoteId:string,input:unknown,email?:string) {
  const data=parseInput(revisionShape,input);
  const db=expandedDb();
  return db.$transaction(async tx=>{
    await lockQuote(tx,quoteId);
    const quote=await tx.quote.findUniqueOrThrow({where:{id:quoteId}});
    if(quote.status==='accepted'){
      const active=await tx.bookingHold.findFirst({where:{quoteRevision:{quoteId},OR:[
        {state:'confirmed'},{state:{in:['held','retryable']},expiresAt:{gt:new Date()}}]}});
      if(active)throw new BookingError('quote_closed');
    }
    if(quote.status==='declined')throw new BookingError('quote_closed');
    const number=quote.currentRevision+1;
    const now=new Date();
    const validUntil=new Date(+now+(data.validMinutes!==undefined?data.validMinutes*60_000:data.validDays*day));
    const revision=await tx.quoteRevision.create({data:{quoteId,number,totalXof:data.totalXof,validUntil,
      lines:data.lines,items:data.items,note:data.note,sentAt:now}});
    await tx.quote.update({where:{id:quoteId},data:{status:'sent',currentRevision:number}});
    const token=await issueQuoteLink(tx,quote);
    const fr=quote.locale==='fr';
    await deliver(tx,{kind:'quote_sent',email:email??'client@example.test',locale:quote.locale,
      subject:(fr?'Votre devis ':'Your quote ')+quote.reference+' · '+String(number).padStart(2,'0'),
      body:fr?'Aucun créneau n’est bloqué avant acceptation.':'Nothing is held until you accept.',
      link:linkPath(quote.locale,token)});
    return revision;
  },{isolationLevel:'ReadCommitted'});
}

async function lockQuote(tx:Prisma.TransactionClient,id:string) {
  if(!z.uuid().safeParse(id).success)throw new BookingError('not_found');
  const [row]=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "Quote" WHERE "id" = ${id}::uuid FOR UPDATE`;
  if(!row)throw new BookingError('not_found');
}

const accept=z.strictObject({quoteId:z.uuid(),revision:z.number().int().positive(),requestKey:z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)});

// Lock order: quote, guest, resources. Only the current, valid revision can be accepted.
// Acceptance rechecks every resource atomically and snapshots the accepted amount.
export async function acceptQuote(token:string,owner:QuoteOwner,input:unknown) {
  const details=parseInput(accept,input);
  const engine=restaurantEngine();
  const db=expandedDb();
  const result=await db.$transaction(async tx=>{
    await lockQuote(tx,details.quoteId);
    const quote=await tx.quote.findUniqueOrThrow({where:{id:details.quoteId},include:{revisions:true}});
    if(!canSee(quote,owner))throw new BookingError('not_found');
    if(quote.status==='declined'||quote.status==='requested')throw new BookingError('quote_closed');
    if(details.revision!==quote.currentRevision)throw new BookingError('quote_superseded');
    const revision=quote.revisions.find(item=>item.number===details.revision)!;
    const now=engine.clockNow;
    const holds=await tx.bookingHold.findMany({where:{quoteRevisionId:revision.id},include:{attempts:{include:{events:true}}}});
    const active=holds.find(hold=>hold.state==='confirmed'||(['held','retryable'].includes(hold.state)&&hold.expiresAt>now));
    if(active)return {hold:active,created:false};
    // Reopening never starts a second payment while an earlier one is unresolved.
    if(holds.some(hold=>hold.attempts.some(attempt=>attempt.state==='pending'||attempt.state==='settled'||
      attempt.events.some(event=>event.kind==='evidence_mismatch'))))throw new BookingError('payment_unresolved');
    if(revision.validUntil<=now){
      await tx.quote.update({where:{id:quote.id},data:{status:'expired'}});
      return {expired:true as const};
    }
    const variant=await tx.bookingVariant.findUniqueOrThrow({where:{key:'quote-custom'}});
    const items=revision.items as QuoteItem[];
    const hold=await engine.claimWithin(tx,token,{
      variantId:variant.id,requestKey:'quote-'+revision.id.slice(0,8)+'-'+details.requestKey.slice(0,40),
      claims:items.map(item=>({windowId:item.windowId,startsAt:new Date(item.startsAt),
        occupiedUntil:new Date(item.occupiedUntil),units:item.units,priceXof:0})),
      totalXof:revision.totalXof,quoteRevisionId:revision.id,
      details:{kind:'quote',quoteId:quote.id,reference:quote.reference,service:quote.service,revision:revision.number,
        lines:revision.lines as QuoteLine[],items:items.map(item=>({label:item.label,startsAt:item.startsAt,units:item.units}))},
    });
    await tx.bookingHold.update({where:{id:hold.id},data:{contactHash:quote.contactHash,accountId:quote.accountId}});
    await tx.quote.update({where:{id:quote.id},data:{status:'accepted'}});
    return {hold,created:true};
  },{isolationLevel:'ReadCommitted'});
  if('expired' in result)throw new BookingError('quote_expired');
  return result;
}

export async function declineQuote(owner:QuoteOwner,quoteId:string) {
  const db=expandedDb();
  return db.$transaction(async tx=>{
    await lockQuote(tx,quoteId);
    const quote=await tx.quote.findUniqueOrThrow({where:{id:quoteId}});
    if(!canSee(quote,owner))throw new BookingError('not_found');
    if(quote.status!=='sent')throw new BookingError('quote_closed');
    return tx.quote.update({where:{id:quoteId},data:{status:'declined'}});
  });
}

// After inventory loss or to add an option. Nothing is held while the team revises.
export async function requestAlternative(owner:QuoteOwner,quoteId:string,note:string) {
  const db=expandedDb();
  return db.$transaction(async tx=>{
    await lockQuote(tx,quoteId);
    const quote=await tx.quote.findUniqueOrThrow({where:{id:quoteId}});
    if(!canSee(quote,owner))throw new BookingError('not_found');
    if(quote.status==='declined')throw new BookingError('quote_closed');
    const request={...(quote.request as Record<string,unknown>),alternative:note.slice(0,300)};
    return tx.quote.update({where:{id:quoteId},data:{status:'requested',request}});
  });
}

export async function readQuote(owner:QuoteOwner,quoteId:string) {
  const db=expandedDb();
  if(!z.uuid().safeParse(quoteId).success)throw new BookingError('not_found');
  const quote=await db.quote.findUnique({where:{id:quoteId},include:{revisions:{orderBy:{number:'desc'},
    include:{holds:{include:{booking:true,attempts:{include:{events:true}}},orderBy:{requestedAt:'desc'}}}}}});
  if(!quote||!canSee(quote,owner))throw new BookingError('not_found');
  const current=quote.revisions.find(item=>item.number===quote.currentRevision)??null;
  const expired=quote.status==='expired'||(quote.status==='sent'&&Boolean(current&&current.validUntil<=new Date()));
  return {quote,current,expired};
}

// Harness helpers that build resource items from the fixtures.
export async function salonItems(date:string,time:string,minutes:number):Promise<QuoteItem[]> {
  const db=expandedDb();
  const startsAt=new Date(date+'T'+time+':00.000Z');
  const window=await db.availabilityWindow.findFirst({where:{resource:{key:'salon-demonstration'},startsAt:{lte:startsAt},endsAt:{gte:new Date(+startsAt+minutes*60_000)}}});
  if(!window)throw new BookingError('unavailable');
  return [{resourceKey:'salon-demonstration',windowId:window.id,startsAt:startsAt.toISOString(),
    occupiedUntil:new Date(+startsAt+minutes*60_000).toISOString(),units:1,label:'Salon · '+date+' '+time}];
}

export async function roomItems(roomKey:string,arrival:string,nights:number,units:number):Promise<QuoteItem[]> {
  const room=stayRoom(roomKey);
  if(!room)throw new BookingError('not_found');
  const db=expandedDb();
  const start=Date.parse(arrival+'T00:00:00Z');
  const windows=await db.availabilityWindow.findMany({where:{resource:{key:roomKey},
    startsAt:{gte:new Date(start),lt:new Date(start+nights*day)}},orderBy:{startsAt:'asc'}});
  if(windows.length!==nights)throw new BookingError('unavailable');
  return windows.map(window=>({resourceKey:roomKey,windowId:window.id,startsAt:window.startsAt.toISOString(),
    occupiedUntil:window.endsAt.toISOString(),units,label:room.fr+' · '+window.startsAt.toISOString().slice(0,10)}));
}
