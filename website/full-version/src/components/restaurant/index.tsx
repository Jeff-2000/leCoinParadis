import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import {Shell} from '../shell/Shell';
import {ActionLink} from '../controls/actions';
import {Icon} from '../Icon';
import {RestaurantCheckout, type CheckoutState} from '../restaurant-checkout';
import {stagePath,bookingEntry,bookingPath,bookingSelection,checkoutContext,isExpandedKind,serviceKind,type ServiceKind,type Stage} from '@/i18n/restaurant-routes';
import {quoteCheckout} from '@/server/account/owner';
import {paymentMethods} from '@/server/payments/provider';
import {expandedDb,expandedEnabled} from '@/server/booking/expanded';
import {expandedSummary} from '../journeys/summary';
import {StayBooking} from '../journeys/StayBooking';
import {LessonBooking} from '../journeys/LessonBooking';
import {QuoteView} from '../journeys/QuoteView';
import {shellPath} from '@/i18n/shell-routes';
import type {Locale} from '@/i18n/locales';
import {restaurantEnabled} from '@/server/booking/restaurant';
import {visit,contactKey,blocked,outcome} from '@/server/booking/visit';
import {Visual} from '../brand-pages/editorial';
import {art,images} from '../brand-pages/content';
import {business} from '@/config/business';
import {Table} from './Table';
import {Appointment} from './Salon';
import {wellnessEnabled,wellnessSelection} from '@/server/booking/wellness';
import {wellnessPilotOffer} from '@/content/wellness-booking';
import {beautySelection} from '@/server/booking/beauty';
import {beautyLength,beautyOffer,isCustomBeauty} from '@/content/beauty-booking';
import {treatmentPath} from '@/content/catalogue';
import s from './restaurant.module.css';

type Props={locale:Locale;stage:Stage;search:Record<string,string|string[]|undefined>};
function Chooser({locale}:{locale:Locale}){
  const fr=locale==='fr';
  return <section className={s.chooser}>
    <div>
      <h1 className="cp-display-l">{fr?'Que souhaitez-vous réserver ?':'What would you like to book?'}</h1>
      <p className="cp-body">{business.location}</p>
    </div>
    <div className={s.collection}>{([
      ['table',images.restaurant,'Réserver une table','Book a table','Restaurant','Restaurant'],
      ['treatment',images.beauty,'Choisir un soin','Choose a treatment','Esthétique et coiffure','Beauty and hair'],
      ['spa',art.wellness,'Demander une disponibilité','Ask about availability','Bien-être','Wellness'],
      ['nights',art.stays,'Choisir mes dates','Choose dates','Hébergement','Accommodation'],
      ['music',art.music,'Découvrir les cours','Explore lessons','Piano et chant','Piano and singing'],
    ] as const).map(([route,image,title,en,caption,english])=><a key={route} href={shellPath(locale,route)}>
      <Visual image={image} priority={route==='table'}/>
      <span className={s.row+' cp-heading-2'}>{fr?caption:english}<Icon name="arrow-up-right"/></span>
      <span className="cp-body">{fr?title:en}</span>
    </a>)}</div>
  </section>;
}

export async function RestaurantFlow({locale,stage,search}:Props){
  const fr=locale==='fr';
  const other=fr?'en':'fr';
  const action='/'+locale+'/reservation-action';
  const appointment=stage==='salon'||stage==='wellness';
  const shared=stage!=='table' && stage!=='group' && stage!=='book';
  const entries:Partial<Record<Stage,ServiceKind>>={wellness:'wellness',salon:'beauty',stay:'stay',lesson:'lesson',quoteView:'quote'};
  const kind=entries[stage]??serviceKind(shared?search.service:null);
  const journey=stage==='stay'||stage==='lesson';
  if(kind==='wellness'&&!wellnessEnabled())notFound();
  // Private expanded journeys and their checkout stages do not exist without the review flag.
  if(isExpandedKind(kind)&&!expandedEnabled())notFound();
  const query=bookingSelection(search);
  const path=(target:Stage,params?:URLSearchParams)=>bookingPath(locale,target,kind,checkoutContext(query,target,params));
  const quoteId=kind==='quote'?query.get('quote'):null;
  const holdId=query.get('hold');
  const entry=bookingEntry(kind);
  const item=stage==='salon'?beautyOffer(query.get('treatment')??''):stage==='wellness'?wellnessPilotOffer(query.get('treatment')??''):undefined;
  if(stage==='salon' && item && isCustomBeauty(item,query.get('length')??'')){
    const quote=new URLSearchParams({treatment:item.slug});
    if(query.has('length'))quote.set('length',query.get('length')!);
    redirect(shellPath(locale,'quote')+'?'+quote);
  }
  const session=kind==='quote'||stage==='book'?null:await visit(kind,holdId);
  const quoteSession=kind==='quote'&&stage!=='quoteView'?await quoteCheckout(quoteId,holdId):null;
  if(kind==='quote'&&stage!=='quoteView'&&!quoteSession)notFound();
  const record=quoteSession?.record??session?.record;
  if(holdId&&!record)notFound();
  const catalogue=kind==='wellness'?'spa':'treatment';
  const selectedAppointment=kind==='wellness'?wellnessSelection:beautySelection;
  let back=kind==='restaurant'?shellPath(locale,'restaurant'):kind==='stay'?shellPath(locale,'stays'):
    kind==='lesson'?shellPath(locale,'music'):kind==='quote'?shellPath(locale,'bookings'):
    item?treatmentPath(locale,catalogue,item.slug):shellPath(locale,catalogue);
  let content;
  let state:CheckoutState|undefined;
  if(stage==='book')content=<Chooser locale={locale}/>;
  else if(!restaurantEnabled())content=<h1>{fr?'Réservations de démonstration indisponibles':'Demo bookings unavailable'}</h1>;
  else if(stage==='quoteView')content=<QuoteView locale={locale} query={query}/>;
  else if(kind!=='quote'&&!session){
    if(kind!=='restaurant')query.set('service',kind);
    redirect(action+(query.size?'?'+query:''));
  }else if(journey){
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    if(record && blocked(record) && !query.has('choose'))redirect(path('status'));
    content=stage==='stay'?<StayBooking locale={locale} query={query} current={current} record={record}/>:
      <LessonBooking locale={locale} query={query} current={current} token={session!.token}/>;
  }else if(appointment){
    if(record && blocked(record))redirect(path('status'));
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    if(record && !query.has('treatment') && !query.has('choose') && (current || outcome(record)==='expired')){
      const chosen=await selectedAppointment(record.hold.variantId);
      query.set('treatment',chosen.item.slug);
      if(chosen.length)query.set('length',chosen.length);
      query.set('date',record.hold.startsAt.toISOString().slice(0,10));
      if(current)query.set('time',record.hold.startsAt.toISOString().slice(11,16));
      redirect(path(entry,query));
    }
    if(kind==='beauty'||kind==='wellness')content=<Appointment kind={kind} locale={locale} current={current} query={query}/>;
  }else if(stage==='table'||stage==='group'){
    if(record && blocked(record))redirect(path('status'));
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    if(stage==='group'||query.has('choose')){
      const previous=new URLSearchParams(query);
      previous.delete('choose');
      if(stage==='group')previous.delete('party');
      back=stagePath(locale,'table')+'?'+previous;
    }
    if(current && record && !query.has('date')){
      const date=record.hold.startsAt.toISOString();
      query.set('date',date.slice(0,10));
      query.set('time',date.slice(11,16));
      if(!query.has('party'))query.set('party',String(record.hold.units));
    }
    content=<Table locale={locale} token={session!.token} current={current} query={query} group={stage==='group'}/>;
  }else{
    if(!record)redirect(path(entry));
    const {hold,attempts,booking}=record;
    const last=attempts.at(-1);
    const result=outcome(record);
    const tracked=attempts.find(a=>a.events.some(e=>['late_settlement','duplicate_settlement','capacity_conflict','evidence_mismatch'].includes(e.kind)))??last;
    const contact=(await cookies()).get(contactKey(kind,quoteId))?.value;
    const profile=contact===hold.id+'-member'?'member':contact===hold.id+'-guest'?'guest':null;
    if(result==='confirmed'&&stage!=='confirmed')redirect(path('confirmed'));
    if(result && result!=='confirmed' && result!=='decline' && stage!=='status')redirect(path('status'));
    if(result && (stage==='status'||stage==='confirmed'))state=result;
    else if(stage==='payment' && profile)state='payment';
    else if(stage!=='checkout')redirect(path('checkout'));
    else state=search.invalid==='1'?'emailError':search.edit==='1'?'edit':profile??'checkout';
    if(state==='edit'||state==='emailError')query.set(state==='edit'?'edit':'invalid','1');
    let appointmentDetails;
    const variantKey=kind==='lesson'&&!hold.details
      ?(await expandedDb().bookingVariant.findUniqueOrThrow({where:{id:hold.variantId},select:{key:true}})).key:undefined;
    const summary=isExpandedKind(kind)?expandedSummary(locale,kind,hold,variantKey):undefined;
    if(summary)back=summary.reselectHref;
    if(kind==='beauty'||kind==='wellness'){
      const {item:booked,length}=await selectedAppointment(hold.variantId);
      const start=hold.startsAt.toISOString();
      const params=new URLSearchParams({treatment:booked.slug,date:start.slice(0,10),time:start.slice(11,16)});
      if(length)params.set('length',length);
      const edit=path(entry,params);
      params.delete('time');
      appointmentDetails={
        title:booked[locale],length:beautyLength(locale,length),
        minutes:(+hold.serviceEndsAt-+hold.startsAt)/60_000,
        editHref:edit,reselectHref:path(entry,params),
      };
      back=appointmentDetails.reselectHref;
    }
    if(state==='confirmed')back=shellPath(locale,'home');
    else if(stage==='payment'||state==='edit'||state==='emailError')back=path('checkout');
    else if(stage==='checkout')back=summary?.editHref??appointmentDetails?.editHref??path('table');
    const mask=decodeURIComponent((await cookies()).get(contactKey(kind,quoteId)+'-mask')?.value??'').split('|');
    const shown=profile==='guest'&&mask.length===2?{name:mask[0]!,email:mask[1]!}:{name:'Alex',email:'alex@example.com'};
    content=<RestaurantCheckout kind={kind} quoteId={quoteId} scopedHold={Boolean(holdId)} appointment={appointmentDetails} summary={summary} locale={locale} hold={hold} state={state} action={action}
      contact={shown} method={(state==='payment'?paymentMethods.find(method=>method===query.get('method')):undefined)??tracked?.method} providerExpired={last?.state==='expired'} retryUnavailable={stage==='status' && search.issue==='1'} bookingReference={booking?.reference}
      lastAttemptId={last?.id} reference={state==='confirmed'?booking?.reference:tracked?.providerReference}/>;
  }
  const shellRoute=stage==='book'?'book':kind==='wellness'?'wellness':kind==='stay'?'stays':kind==='lesson'?'music':
    kind==='quote'?'bookings':appointment||kind==='beauty'?'beauty':'table';
  const preview={wellness:['Bien-être','Wellness'],stay:['Hébergement','Accommodation'],lesson:['Piano et chant','Piano and singing'],
    quote:['Devis','Quotations']} as Partial<Record<ServiceKind,[string,string]>>;
  const previewLabel=preview[kind];
  return <Shell locale={locale} route={shellRoute} languageHref={bookingPath(other,stage,kind,query)}>
    <main id="main-content" tabIndex={-1} className={s.main} data-stage={state??stage} data-task={record?.hold.id}>
      <div className={s.top}>
        <ActionLink href={back} kind="secondary"><Icon name="chevron-left" size={16}/>{state==='confirmed'?(fr?'Accueil':'Home'):(fr?'Retour':'Back')}</ActionLink>
        <div className="cp-small">Données fictives / Sample data{previewLabel&&<><br/>{fr?'Aperçu privé · '+previewLabel[0]:'Private preview · '+previewLabel[1]}</>}{state&&<><br/>Paiement simulé / Simulated payment</>}</div>
      </div>
      {content}
      <script defer src="/restaurant.js"/>
    </main>
  </Shell>;
}
