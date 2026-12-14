import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {isLocale} from '@/i18n/locales';
import {bookingEntry,bookingPath,bookingSelection,checkoutContext,isExpandedKind,serviceKind,type Stage} from '@/i18n/restaurant-routes';
import {quoteCheckout} from '@/server/account/owner';
import {shellPath} from '@/i18n/shell-routes';
import {accountPath} from '@/i18n/account-routes';
import {expandedDb,expandedEnabled} from '@/server/booking/expanded';
import {reserveStay} from '@/server/booking/stay';
import {reserveLesson,reservePackage} from '@/server/booking/lesson';
import {accountCookie,accountFor,emailHash,fictionalEmail,maskEmail} from '@/server/account/access';
import {restaurantEnabled,restaurantEngine,reserveRestaurant} from '@/server/booking/restaurant';
import {visit,sessionKey,contactKey,outcome,blocked,recoverable} from '@/server/booking/visit';
import {reserveBeauty} from '@/server/booking/beauty';
import {reserveWellness,wellnessEnabled} from '@/server/booking/wellness';
import {paymentMethods} from '@/server/payments/provider';

type Context=RouteContext<'/[locale]/reservation-action'>;
const unavailable=()=>new Response(null,{status:404});
function go(location:string) {
  return new NextResponse(null,{status:303,headers:{Location:location,'Cache-Control':'private, no-store'}});
}
function options(request:NextRequest) {
  return {path:'/',httpOnly:true,sameSite:'lax' as const,secure:request.nextUrl.protocol==='https:'};
}

// Establish ownership before rendering the first submit button, even without JS.
export async function GET(request:NextRequest,{params}:Context) {
  const {locale}=await params;
  if(!isLocale(locale)||!restaurantEnabled())return unavailable();
  const kind=serviceKind(request.nextUrl.searchParams.get('service'));
  if(kind==='wellness'&&!wellnessEnabled())return unavailable();
  if(isExpandedKind(kind)&&!expandedEnabled())return unavailable();
  const query=bookingSelection(Object.fromEntries(request.nextUrl.searchParams));
  const response=go(bookingPath(locale,bookingEntry(kind),kind,query));
  if(kind!=='quote'&&!await visit(kind))response.cookies.set(sessionKey,await restaurantEngine().createGuest(),options(request));
  return response;
}

export async function POST(request:NextRequest,{params}:Context) {
  const {locale}=await params;
  if(!isLocale(locale)||!restaurantEnabled())return unavailable();
  const origin=request.headers.get('origin');
  if(!origin || origin!==request.nextUrl.protocol+'//'+request.headers.get('host'))return new Response(null,{status:403});
  const form=await request.formData();
  const kind=serviceKind(form.get('service'));
  if(kind==='wellness'&&!wellnessEnabled())return unavailable();
  if(isExpandedKind(kind)&&!expandedEnabled())return unavailable();
  const entry=bookingEntry(kind);
  const intent=form.get('intent');
  const quoteId=kind==='quote'?form.get('quote'):null;
  const idField=form.get('holdId');
  const holdId=typeof idField==='string'?idField:null;
  const quote=kind==='quote'?await quoteCheckout(quoteId,holdId):null;
  if(kind==='quote'&&(!quote||intent==='reserve'))return unavailable();
  const session=kind==='quote'?null:await visit(kind,form.has('scopedHold')?holdId:null);
  if(!session&&!quote)return unavailable();
  const record=quote?.record??session?.record;
  const access=quote?.access??session!.token;
  const ids=new URLSearchParams();
  if(quote){ids.set('quote',quote.access.quoteId);ids.set('hold',quote.record.hold.id);}
  else if(form.has('scopedHold')&&record)ids.set('hold',record.hold.id);
  const path=(stage:Stage,query?:URLSearchParams)=>bookingPath(locale,stage,kind,checkoutContext(ids,stage,query));
  const send=(stage:Stage,query?:URLSearchParams)=>go(path(stage,query));
  const engine=restaurantEngine();
  if(intent==='reserve'){
    if(record && blocked(record))return send('status');
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    const selection=bookingSelection(Object.fromEntries(new URLSearchParams(
      [...form].filter((entry):entry is [string,string]=>typeof entry[1]==='string'),
    )));
    selection.delete('time');
    if((form.get('current')||undefined)!==current)return send(current?'checkout':entry,selection);
    const windowId=String(form.get('windowId'));
    const requestKey=String(form.get('requestKey'));
    try {
      if(kind==='beauty'){
        await reserveBeauty(session!.token,{
          windowId,requestKey,treatment:form.get('treatment'),length:form.get('length'),startsAt:form.get('startsAt'),
        },current);
      }else if(kind==='stay'){
        await reserveStay(session!.token,{
          requestKey,room:form.get('room'),arrival:form.get('arrival'),departure:form.get('departure'),
          guests:Number(form.get('guests')),expectedTotal:Number(form.get('expectedTotal')),
        },current);
      }else if(kind==='lesson'){
        const discipline=form.get('discipline');
        if(form.get('format')==='package'){
          const starts=String(form.get('starts')??'').split(',').filter(Boolean);
          await reservePackage(session!.token,{discipline,mode:form.get('mode'),starts,requestKey},current);
        }else{
          await reserveLesson(session!.token,{discipline,windowId,startsAt:form.get('startsAt'),requestKey},current);
        }
      }else if(kind==='wellness'){
        await reserveWellness(session!.token,{
          windowId,requestKey,treatment:form.get('treatment'),startsAt:form.get('startsAt'),
        },current);
      }else{
        await reserveRestaurant(session!.token,{windowId,requestKey,quantity:Number(form.get('quantity'))},current);
      }
      return send('checkout');
    }catch(error){
      const code=recoverable(error);
      if(code==='payment_unresolved')return send('status');
      const query=kind==='restaurant'?new URLSearchParams():selection;
      // Expanded journeys explain the specific reason: a changed total, occupancy or a lapsed credit window.
      query.set(code==='price_changed'?'price':'issue',code==='occupancy'?'occupancy':code==='credit_expired'?'validity':'1');
      return send(entry,query);
    }
  }
  if(!record || holdId!==record.hold.id)return unavailable();
  const id=record.hold.id;
  const last=record.attempts.at(-1);
  const result=outcome(record);
  if(intent==='refresh' && last){
    await engine.refreshPayment(access,id,last.id);
    return send('status');
  }
  if(result && result!=='decline')return send('status');
  const key=contactKey(kind,quote?.access.quoteId);
  const contact=request.cookies.get(key)?.value;
  const ready=contact===id+'-guest'||contact===id+'-member';
  if(intent==='terms'||intent==='privacy'){
    const stage=ready&&form.get('returnStage')==='payment'?'payment':'checkout';
    const query=new URLSearchParams({hold:id});
    const method=paymentMethods.find(method=>method===form.get('method'));
    if(stage==='payment'&&method)query.set('method',method);
    if(stage==='checkout'&&form.get('returnEdit')==='1')query.set('edit','1');
    return go(shellPath(locale,intent)+'?'+new URLSearchParams({from:path(stage,query)}));
  }
  if(intent==='pay' && ready){
    const method=z.enum(paymentMethods).safeParse(form.get('method'));
    if(!method.success)return send('payment');
    if(form.get('lastAttemptId')!==(last?.id??''))return send('status');
    try{
      await engine.startPayment(access,id,{method:method.data,requestKey:last?.id??'initial'});
    }catch(error){
      const code=recoverable(error);
      if(code==='payment_unresolved'&&quote)return send('quoteView',new URLSearchParams({issue:'unresolved'}));
      if(code==='unavailable' && result==='decline'){
        return send('status',new URLSearchParams({issue:'1'}));
      }
    }
    return send('status');
  }
  if((intent==='payment'||intent==='retry')&&ready)return send('payment');
  if(intent==='guest'||intent==='edit')return send('checkout',new URLSearchParams({edit:'1'}));
  if(intent==='details'||intent==='member'){
    let mask:string|undefined;
    if(expandedEnabled()){
      if(intent==='member'){
        // A real (preview) account. Without a session, sign in and come back to this exact step.
        const account=await accountFor(request.cookies.get(accountCookie)?.value);
        if(!account)return go(accountPath(locale,'signIn',{next:path('checkout',new URLSearchParams({hold:id}))}));
        if(!await linkHold(id,{accountId:account.id,contactHash:account.emailHash},Boolean(quote)))
          return send('checkout',new URLSearchParams({invalid:'1'}));
      }else{
        const name=String(form.get('name')??'').trim();
        const email=fictionalEmail(form.get('email'));
        if(!email||name.length<1||name.length>80)return send('checkout',new URLSearchParams({invalid:'1'}));
        // Only a keyed fingerprint is stored, for retrieval. The display mask stays in this browser.
        if(!await linkHold(id,{contactHash:emailHash(email)},Boolean(quote)))
          return send('checkout',new URLSearchParams({invalid:'1'}));
        mask=name.slice(0,40)+'|'+maskEmail(email);
      }
    }else if(intent==='details' && (form.get('name')!=='Alex'||form.get('email')!=='alex@example.com'))
      return send('checkout',new URLSearchParams({invalid:'1'}));
    // Only the review persona flag is stored. Never save submitted contact fields.
    const response=send('checkout');
    const cookie=quote?{...options(request),expires:record.hold.expiresAt}:options(request);
    response.cookies.set(key,id+(intent==='member'?'-member':'-guest'),cookie);
    if(mask)response.cookies.set(key+'-mask',encodeURIComponent(mask),cookie);
    return response;
  }
  return send('checkout');
}

// Before payment the contact can change. The database trigger refuses it afterwards and
// keeps an account link permanent.
async function linkHold(holdId:string,data:{accountId?:string;contactHash:string},preserveContact=false) {
  const db=expandedDb();
  const hold=await db.bookingHold.findUniqueOrThrow({where:{id:holdId},select:{accountId:true,contactHash:true,_count:{select:{attempts:true}}}});
  if(preserveContact && hold.contactHash!==data.contactHash)return false;
  if(hold._count.attempts)return true;
  await db.bookingHold.update({where:{id:holdId},data:{
    contactHash:data.contactHash,
    ...(data.accountId && !hold.accountId?{accountId:data.accountId}:{}),
  }});
  return true;
}
