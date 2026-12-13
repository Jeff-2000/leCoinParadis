import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {isLocale} from '@/i18n/locales';
import {stagePath,selection,type Stage} from '@/i18n/restaurant-routes';
import {restaurantEnabled,restaurantEngine,reserveRestaurant} from '@/server/booking/restaurant';
import {visit,sessionKey,outcome,blocked,recoverable} from '@/server/booking/visit';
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
  const query=selection(Object.fromEntries(request.nextUrl.searchParams));
  const response=go(stagePath(locale,'table')+query);
  if(!await visit())response.cookies.set(sessionKey,await restaurantEngine().createGuest(),options(request));
  return response;
}

export async function POST(request:NextRequest,{params}:Context) {
  const {locale}=await params;
  if(!isLocale(locale)||!restaurantEnabled())return unavailable();
  const origin=request.headers.get('origin');
  if(!origin || origin!==request.nextUrl.protocol+'//'+request.headers.get('host'))return new Response(null,{status:403});
  const session=await visit();
  if(!session)return unavailable();
  const {token,record}=session;
  const send=(stage:Stage)=>go(stagePath(locale,stage));
  const form=await request.formData();
  const intent=form.get('intent');
  const engine=restaurantEngine();
  if(intent==='reserve'){
    if(record && blocked(record))return send('status');
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    if((form.get('current')||undefined)!==current)return send(current?'checkout':'table');
    try {
      await reserveRestaurant(token,{windowId:String(form.get('windowId')),quantity:Number(form.get('quantity')),requestKey:String(form.get('requestKey'))},current);
      return send('checkout');
    }catch(error){
      if(recoverable(error)==='payment_unresolved')return send('status');
      return go(stagePath(locale,'table')+'?issue=1');
    }
  }
  if(!record || form.get('holdId')!==record.hold.id)return unavailable();
  const id=record.hold.id;
  const last=record.attempts.at(-1);
  const result=outcome(record);
  if(intent==='refresh' && last){
    await engine.refreshPayment(token,id,last.id);
    return send('status');
  }
  if(result && result!=='decline')return send('status');
  const contact=request.cookies.get('cp-contact')?.value;
  const ready=contact===id+'-guest'||contact===id+'-member';
  if(intent==='pay' && ready){
    const method=z.enum(paymentMethods).safeParse(form.get('method'));
    if(!method.success)return send('payment');
    if(form.get('lastAttemptId')!==(last?.id??''))return send('status');
    try{
      await engine.startPayment(token,id,{method:method.data,requestKey:last?.id??'initial'});
    }catch(error){
      if(recoverable(error)==='unavailable' && result==='decline'){
        return go(stagePath(locale,'status')+'?issue=1');
      }
    }
    return send('status');
  }
  if((intent==='payment'||intent==='retry')&&ready)return send('payment');
  if(intent==='guest'||intent==='edit')return go(stagePath(locale,'checkout')+'?edit=1');
  if(intent==='details'||intent==='member'){
    if(intent==='details' && (form.get('name')!=='Alex'||form.get('email')!=='alex@example.com'))
      return go(stagePath(locale,'checkout')+'?invalid=1');
    // Only the review persona flag is stored. Never save submitted contact fields.
    const response=send('checkout');
    response.cookies.set('cp-contact',id+(intent==='member'?'-member':'-guest'),options(request));
    return response;
  }
  return send('checkout');
}
