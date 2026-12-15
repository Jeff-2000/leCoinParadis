import {accountViewAt,accountPath} from '../../i18n/account-routes';
import {stageAt,stagePath} from '../../i18n/restaurant-routes';
import {shellPath,shellRouteAt} from '../../i18n/shell-routes';
import {isLocale,type Locale} from '../../i18n/locales';
import {createHash,createHmac,randomBytes} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {z} from 'zod';
import {accessMinutes} from '../../content/expanded-fixtures';
import {expandedDb} from '../booking/expanded';
import {BookingError} from '../booking/policy';

export const accountCookie='cp-account';
export const grantCookie='cp-guest';
export const draftCookie='cp-quote-draft';
const tokenShape=/^[a-f0-9]{64}$/;
const sha=(value:string)=>createHash('sha256').update(value).digest('hex');

// The preview accepts only reserved fictional domains, so no real person can be addressed.
const fictional=/^[^@\s]+@(example\.(com|org|net)|[a-z0-9-]+(\.[a-z0-9-]+)*\.(test|invalid|example))$/i;
export const emailSchema=z.email().max(254).refine(value=>fictional.test(value));
export function fictionalEmail(value:unknown):string|null {
  const parsed=emailSchema.safeParse(typeof value==='string'?value.trim():value);
  return parsed.success?parsed.data.toLowerCase():null;
}

// Keyed so a leaked table cannot be matched against address lists.
export function emailHash(email:string) {
  const key=process.env.CP_ACCESS_KEY;
  if(!key)throw new BookingError('not_found');
  return createHmac('sha256',key).update('email:'+email.trim().toLowerCase()).digest('hex');
}

export function maskEmail(email:string) {
  const [name='',domain='']=email.split('@');
  return (name.slice(0,1)||'*')+'***@'+domain;
}

export async function deliver(tx:Prisma.TransactionClient,message:{
  kind:string;email:string;locale:string;subject:string;body:string;link?:string;
}) {
  await tx.previewOutbox.create({data:{kind:message.kind,recipient:maskEmail(message.email),locale:message.locale,
    subject:message.subject,body:message.body,link:message.link}});
}

// Same-site relative paths only. Anything else falls back to the account home.
export function safeNext(value:unknown,fallback:string) {
  return typeof value==='string' && /^\/(fr|en)(\/[a-z0-9\-/]*)?(\?[a-zA-Z0-9=&%_.:-]*)?$/.test(value) && !value.startsWith('//')
    ?value:fallback;
}

export function localizedNext(value:unknown,locale:Locale,fallback:string) {
  const safe=safeNext(value,'');
  if(!safe)return fallback;
  const [path,query='']=safe.split('?');
  const [,source,...segments]=path!.split('/');
  if(!source||!isLocale(source))return fallback;
  if(source===locale)return safe;
  if(segments[0]===(source==='fr'?'mon-espace':'my-bookings')){
    const view=accountViewAt(source,segments.slice(1));
    if(view)return accountPath(locale,view,new URLSearchParams(query));
  }
  const stage=stageAt(source,path!);
  const shell=shellRouteAt(source,path!);
  const target=stage?stagePath(locale,stage):shell?shellPath(locale,shell):null;
  return target?target+(query?'?'+query:''):fallback;
}

async function issue(tx:Prisma.TransactionClient,data:{purpose:'sign_in'|'guest_access';emailHash:string;
  holdId?:string;quoteId?:string;next?:string;minutes:number}) {
  const token=randomBytes(32).toString('hex');
  const {minutes,...rest}=data;
  await tx.accessToken.create({data:{...rest,tokenHash:sha(token),expiresAt:new Date(Date.now()+minutes*60_000)}});
  return token;
}

export function linkPath(locale:string,token:string) {
  return '/'+locale+(locale==='fr'?'/mon-espace/lien':'/my-bookings/link')+'?token='+token;
}

// The response never reveals whether an account exists.
export async function requestSignIn(email:string,locale:'fr'|'en',next:string) {
  const db=expandedDb();
  await db.$transaction(async tx=>{
    const token=await issue(tx,{purpose:'sign_in',emailHash:emailHash(email),next,minutes:accessMinutes.signIn});
    const fr=locale==='fr';
    await deliver(tx,{kind:'sign_in',email,locale,subject:fr?'Votre lien de connexion':'Your sign-in link',
      body:fr?'Ce lien expire dans 15 minutes et ne fonctionne qu’une fois.':'This link expires in 15 minutes and works once.',
      link:linkPath(locale,token)});
  });
}

// A reference alone grants nothing. A matching address receives a one-time link.
export async function requestGuestAccess(email:string,reference:string,locale:'fr'|'en') {
  const db=expandedDb();
  const hash=emailHash(email);
  const ref=reference.trim().toUpperCase().slice(0,80);
  await db.$transaction(async tx=>{
    const booking=await tx.booking.findFirst({where:{reference:ref,hold:{contactHash:hash}},select:{holdId:true}});
    const credit=booking?null:await tx.creditUse.findFirst({
      where:{reference:ref,hold:{contactHash:hash}},select:{holdId:true}});
    const quote=booking||credit?null:await tx.quote.findFirst({where:{reference:ref,contactHash:hash},select:{id:true}});
    const holdId=booking?.holdId??credit?.holdId??undefined;
    if(!holdId && !quote)return;
    const token=await issue(tx,{purpose:'guest_access',emailHash:hash,holdId,quoteId:quote?.id,minutes:accessMinutes.guestLink});
    const fr=locale==='fr';
    await deliver(tx,{kind:'guest_access',email,locale,subject:fr?'Accès à votre réservation':'Access your booking',
      body:(fr?'Référence ':'Reference ')+ref+(fr?'. Lien valable 30 minutes, une seule fois.':'. Link valid for 30 minutes, once.'),
      link:linkPath(locale,token)});
  });
}

export async function issueQuoteLink(tx:Prisma.TransactionClient,quote:{id:string;contactHash:string}) {
  return issue(tx,{purpose:'guest_access',emailHash:quote.contactHash,quoteId:quote.id,minutes:accessMinutes.guestLink});
}

export type Consumed =
  | {kind:'session';token:string;next:string|null}
  | {kind:'grant';token:string;holdId:string|null;quoteId:string|null}
  | {kind:'expired'|'used'|'invalid'};

// Single use: the conditional update succeeds for exactly one request.
export async function consumeLink(raw:unknown):Promise<Consumed> {
  if(typeof raw!=='string' || !tokenShape.test(raw))return {kind:'invalid'};
  const db=expandedDb();
  return db.$transaction(async tx=>{
    const row=await tx.accessToken.findUnique({where:{tokenHash:sha(raw)}});
    if(!row)return {kind:'invalid'};
    const now=new Date();
    if(row.usedAt)return {kind:'used'};
    if(row.expiresAt<=now)return {kind:'expired'};
    const claimed=await tx.accessToken.updateMany({where:{id:row.id,usedAt:null},data:{usedAt:now}});
    if(claimed.count!==1)return {kind:'used'};
    const token=randomBytes(32).toString('hex');
    if(row.purpose==='sign_in'){
      const account=await tx.customerAccount.upsert({where:{emailHash:row.emailHash},update:{},create:{emailHash:row.emailHash}});
      await tx.accountSession.create({data:{tokenHash:sha(token),accountId:account.id,
        expiresAt:new Date(+now+accessMinutes.session*60_000)}});
      return {kind:'session',token,next:row.next};
    }
    await tx.guestGrant.create({data:{tokenHash:sha(token),emailHash:row.emailHash,holdId:row.holdId,quoteId:row.quoteId,
      expiresAt:new Date(+now+accessMinutes.grant*60_000)}});
    return {kind:'grant',token,holdId:row.holdId,quoteId:row.quoteId};
  });
}

export async function accountFor(token:string|undefined) {
  if(!token || !tokenShape.test(token))return null;
  const session=await expandedDb().accountSession.findUnique({where:{tokenHash:sha(token)},include:{account:true}});
  return session && session.expiresAt>new Date()?session.account:null;
}

export async function grantFor(token:string|undefined) {
  if(!token || !tokenShape.test(token))return null;
  const grant=await expandedDb().guestGrant.findUnique({where:{tokenHash:sha(token)}});
  return grant && grant.expiresAt>new Date()?grant:null;
}

export async function signOut(token:string|undefined) {
  if(token && tokenShape.test(token))await expandedDb().accountSession.deleteMany({where:{tokenHash:sha(token)}});
}
