import {randomUUID} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {isLocale,type Locale} from '@/i18n/locales';
import {accountPath} from '@/i18n/account-routes';
import {bookingPath} from '@/i18n/restaurant-routes';
import {shellPath} from '@/i18n/shell-routes';
import {expandedDb,expandedEnabled} from '@/server/booking/expanded';
import {BookingError} from '@/server/booking/policy';
import {restaurantEngine} from '@/server/booking/restaurant';
import {sessionKey} from '@/server/booking/visit';
import {acceptQuote,declineQuote,issueRevision,quoteServices,requestAlternative,requestQuote,roomItems,salonItems} from '@/server/booking/quote';
import {bookWithCredit} from '@/server/booking/lesson';
import {accountCookie,consumeLink,draftCookie,fictionalEmail,grantCookie,requestGuestAccess,requestSignIn,localizedNext,signOut} from '@/server/account/access';
import {linkGrantToAccount,submitRequest,type RequestKind} from '@/server/account/customer';
import {creditOwner,currentOwner,holdOwner,quoteOwner} from '@/server/account/owner';
import {accessMinutes} from '@/content/expanded-fixtures';

type Context={params:Promise<{locale:string}>};
const unavailable=()=>new Response(null,{status:404});
function go(location:string) {
  return new NextResponse(null,{status:303,headers:{Location:location,'Cache-Control':'private, no-store'}});
}
const loopback=(request:NextRequest)=>/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(request.headers.get('host')??'');
const text=(form:FormData,key:string,max=600)=>{const value=form.get(key);return typeof value==='string'?value.trim().slice(0,max):'';};
const code=(error:unknown)=>{if(error instanceof BookingError)return error.code;throw error;};
const issueOf:Record<string,string>={quote_superseded:'superseded',quote_expired:'expired',unavailable:'unavailable',
  quote_closed:'closed',payment_unresolved:'unresolved',conflicting_request:'closed'};

// One POST endpoint for quotations, credits, sign-in, guest access and account requests.
// Every action is same-origin, rechecked on the server and redirects so a refresh never repeats it.
export async function POST(request:NextRequest,{params}:Context) {
  const {locale:raw}=await params;
  if(!isLocale(raw)||!expandedEnabled())return unavailable();
  const locale:Locale=raw;
  const origin=request.headers.get('origin');
  if(!origin || origin!==request.nextUrl.protocol+'//'+request.headers.get('host'))return new Response(null,{status:403});
  const form=await request.formData();
  const intent=text(form,'intent',40);
  const cookie={path:'/',httpOnly:true,sameSite:'lax' as const,secure:request.nextUrl.protocol==='https:'};
  const owner=(await currentOwner())!;
  const engine=restaurantEngine();
  // Quote acceptance claims inventory for this browser, so it needs a booking visit.
  let fresh:string|null=null;
  const token=async()=>owner.token??(fresh??=await engine.createGuest());
  const finish=(response:NextResponse)=>{if(fresh)response.cookies.set(sessionKey,fresh,cookie);return response;};
  const quoteId=text(form,'quoteId',40);
  const quoteHref=(extra?:Record<string,string>)=>bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:quoteId,...extra}));

  if(intent==='quote-request'){
    const draft={service:text(form,'service',20),summary:text(form,'summary'),preferredDate:text(form,'preferredDate',10),
      context:text(form,'context',200)};
    const email=fictionalEmail(form.get('email'));
    const consent=form.get('consent')==='yes';
    const problems=[!quoteServices.includes(draft.service as never)&&'service',draft.summary.length<5&&'summary',
      !email&&'email',!consent&&'consent'].filter(Boolean) as string[];
    const back=(issue:string)=>{
      const response=go(shellPath(locale,'quote')+'?'+new URLSearchParams({issue})+'#demande');
      // Fields return without JavaScript and without putting them in the address bar.
      response.cookies.set(draftCookie,encodeURIComponent(JSON.stringify({...draft,email:text(form,'email',254)})),
        {...cookie,maxAge:600});
      return response;
    };
    if(problems.length)return back(problems.join(','));
    if(draft.summary.includes('échec')||email==='failed@example.invalid')return back('failed');
    const visitor=await token();
    const guestId=await expandedDb().$transaction(tx=>engine.guestId(tx,visitor));
    try {
      const quote=await requestQuote(guestId,{service:draft.service,locale,summary:draft.summary,
        preferredDate:/^\d{4}-\d{2}-\d{2}$/.test(draft.preferredDate)?draft.preferredDate:undefined,
        context:draft.context||undefined},email!,owner.account?.id);
      const response=finish(go(bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:quote.id}))));
      response.cookies.delete(draftCookie);
      return response;
    } catch(error){ return back(code(error)==='invalid_request'?'summary':'failed'); }
  }

  if(intent==='quote-accept'){
    try {
      const {hold}=await acceptQuote(await token(),quoteOwner(owner),{quoteId,revision:Number(form.get('revision')),
        requestKey:text(form,'requestKey',80)||randomUUID()});
      return finish(go(bookingPath(locale,'checkout','quote',new URLSearchParams({quote:quoteId,hold:hold.id}))));
    } catch(error){ return finish(go(quoteHref({issue:issueOf[code(error)]??'closed'}))); }
  }
  if(intent==='quote-decline'||intent==='quote-alternative'){
    try {
      if(intent==='quote-decline')await declineQuote(quoteOwner(owner),quoteId);
      else await requestAlternative(quoteOwner(owner),quoteId,text(form,'note',300)||'option');
      return go(quoteHref(intent==='quote-alternative'?{done:'alternative'}:{}));
    } catch(error){ return go(quoteHref({issue:issueOf[code(error)]??'closed'})); }
  }

  if(intent==='credit-book'){
    const entitlementId=text(form,'entitlementId',40);
    const back=(extra:Record<string,string>)=>go(accountPath(locale,'lessons',{entitlement:entitlementId,...extra}));
    try {
      const {use}=await bookWithCredit(creditOwner(owner),{entitlementId,
        windowId:text(form,'windowId',40),startsAt:text(form,'startsAt',40),requestKey:text(form,'requestKey',80)});
      return back({booked:use.reference});
    } catch(error){ return back({issue:code(error)}); }
  }

  if(intent==='sign-in'){
    const email=fictionalEmail(form.get('email'));
    const next=localizedNext(form.get('next'),locale,accountPath(locale,'home'));
    if(!email)return go(accountPath(locale,'signIn',{issue:'email',next}));
    await requestSignIn(email,locale,next);
    return go(accountPath(locale,'signIn',{sent:'1'}));
  }
  if(intent==='guest-access'){
    const email=fictionalEmail(form.get('email'));
    const reference=text(form,'reference',80);
    if(!email||!/^CP-[A-Z0-9-]{4,60}$/i.test(reference))return go(accountPath(locale,'guest',{issue:email?'reference':'email'}));
    await requestGuestAccess(email,reference,locale);
    // The same answer whether or not anything matched.
    return go(accountPath(locale,'guest',{sent:'1'}));
  }
  if(intent==='consume-link'){
    const result=await consumeLink(form.get('token'));
    if(result.kind==='session'){
      const response=go(localizedNext(result.next,locale,accountPath(locale,'home')));
      response.cookies.set(accountCookie,result.token,{...cookie,maxAge:accessMinutes.session*60});
      return response;
    }
    if(result.kind==='grant'){
      const response=go(result.holdId?accountPath(locale,'booking',{id:result.holdId}):
        result.quoteId?bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:result.quoteId})):accountPath(locale,'home'));
      response.cookies.set(grantCookie,result.token,{...cookie,maxAge:accessMinutes.grant*60});
      return response;
    }
    return go(accountPath(locale,'link',{issue:result.kind}));
  }
  if(intent==='sign-out'){
    await signOut(request.cookies.get(accountCookie)?.value);
    const response=go(accountPath(locale,'home',{signedOut:'1'}));
    response.cookies.delete(accountCookie);
    response.cookies.delete(grantCookie);
    return response;
  }
  if(intent==='link-account'){
    if(!owner.account)return go(accountPath(locale,'signIn',{next:accountPath(locale,'home')}));
    if(!owner.grant)return go(accountPath(locale,'home'));
    const result=await linkGrantToAccount(owner.account.id,owner.grant);
    const response=go(accountPath(locale,'home',{linked:result}));
    if(result==='linked'||result==='already')response.cookies.delete(grantCookie);
    return response;
  }
  if(intent==='request'){
    const holdId=text(form,'holdId',40);
    const kind=text(form,'kind',20) as RequestKind;
    if(!['change','cancel','refund_review'].includes(kind))return go(accountPath(locale,'booking',{id:holdId}));
    try {
      const result=await submitRequest(holdOwner(owner),holdId,kind);
      return go(accountPath(locale,'booking',{id:holdId,request:kind,result:result.status,reason:result.reason}));
    } catch(error){ code(error); return go(accountPath(locale,'home')); }
  }

  // Private review harness: issue and revise quotes. Loopback only, never in a public build.
  if(intent==='harness-revise'){
    if(!loopback(request))return new Response(null,{status:403});
    const desk=(extra:Record<string,string>)=>go(accountPath(locale,'desk',extra));
    try {
      const kind=text(form,'items',10);
      const date=text(form,'date',10),time=text(form,'time',5);
      const items=kind==='room'?await roomItems(text(form,'room',30),date,Math.max(1,Number(form.get('nights'))||1),
        Math.max(1,Number(form.get('units'))||1)):await salonItems(date,time,Math.max(15,Number(form.get('minutes'))||90));
      const total=Math.round(Number(form.get('total')));
      const minutes=Number(form.get('validMinutes'));
      await issueRevision(quoteId,{totalXof:total,lines:[{label:text(form,'line',120)||'Prestation sur mesure',amountXof:total}],
        items,note:text(form,'note',400)||undefined,
        ...(minutes>0?{validMinutes:Math.min(minutes,60*24*30)}:{validDays:Math.max(0,Math.min(30,Number(form.get('validDays'))||5))})});
      return desk({issued:quoteId});
    } catch(error){ return desk({issue:code(error),quote:quoteId}); }
  }
  return go(accountPath(locale,'home'));
}
