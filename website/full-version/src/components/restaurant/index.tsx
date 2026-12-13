import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {Shell} from '../shell/Shell';
import {ActionLink} from '../controls/actions';
import {Icon} from '../Icon';
import {RestaurantCheckout, type CheckoutState} from '../restaurant-checkout';
import {stagePath,selection,type Stage} from '@/i18n/restaurant-routes';
import {shellPath} from '@/i18n/shell-routes';
import type {Locale} from '@/i18n/locales';
import {restaurantEnabled} from '@/server/booking/restaurant';
import {visit,blocked,outcome} from '@/server/booking/visit';
import {Table} from './Table';
import s from './restaurant.module.css';

type Props={locale:Locale;stage:Stage;search:Record<string,string|string[]|undefined>};
function Chooser({locale}:{locale:Locale}){
  const fr=locale==='fr';
  return <div className={s.grid}>
    <div className={s.intro}><span className="cp-eyebrow">Le Coin Paradis</span>
      <h1 className="cp-display-l">{fr?'Réserver':'Book a visit'}</h1></div>
    <div className={s.stack}>{([
      ['table','utensils','Réserver une table','Book a table','Restaurant','Restaurant'],
      ['treatment','scissors','Choisir un soin','Choose a treatment','Esthétique et coiffure','Beauty and hair'],
      ['spa','leaf','Demander une disponibilité','Ask about availability','Bien-être','Wellness'],
      ['nights','bed','Choisir mes dates','Choose dates','Hébergement','Accommodation'],
      ['music','music','Découvrir les cours','Explore lessons','Piano et chant','Piano and singing'],
    ] as const).map(([route,icon,title,en,caption,english])=><a key={route} href={shellPath(locale,route)}
      className={s.choice}>
      <Icon name={icon}/><span><small className="cp-eyebrow">{fr?caption:english}</small><br/>{fr?title:en}</span><Icon name="arrow-right"/>
    </a>)}</div>
  </div>;
}

export async function RestaurantFlow({locale,stage,search}:Props){
  const fr=locale==='fr';
  const other=fr?'en':'fr';
  const action='/'+locale+'/reservation-action';
  const query=new URLSearchParams(selection(search));
  const session=stage==='book'?null:await visit();
  const record=session?.record;
  let back=shellPath(locale,'restaurant');
  let content;
  let state:CheckoutState|undefined;
  if(stage==='book')content=<Chooser locale={locale}/>;
  else if(!restaurantEnabled())content=<h1>{fr?'Réservations de démonstration indisponibles':'Demo bookings unavailable'}</h1>;
  else if(!session)redirect(action+selection(search));
  else if(stage==='table'||stage==='group'){
    if(record && blocked(record))redirect(stagePath(locale,'status'));
    const current=record && ['held','retryable'].includes(record.hold.state)?record.hold.id:undefined;
    if(stage==='group')back=stagePath(locale,'table');
    if(current && record && !query.has('date')){
      const date=record.hold.startsAt.toISOString();
      query.set('date',date.slice(0,10));
      query.set('time',date.slice(11,16));
      if(!query.has('party'))query.set('party',String(record.hold.units));
    }
    content=<Table locale={locale} token={session.token} current={current} query={query} group={stage==='group'}/>;
  }else{
    if(!record)redirect(stagePath(locale,'table'));
    const {hold,attempts,booking}=record;
    const last=attempts.at(-1);
    const result=outcome(record);
    const tracked=attempts.find(a=>a.events.some(e=>['late_settlement','duplicate_settlement','capacity_conflict','evidence_mismatch'].includes(e.kind)))??last;
    const contact=(await cookies()).get('cp-contact')?.value;
    const profile=contact===hold.id+'-member'?'member':contact===hold.id+'-guest'?'guest':null;
    if(result==='confirmed'&&stage!=='confirmed')redirect(stagePath(locale,'confirmed'));
    if(result && result!=='confirmed' && result!=='decline' && stage!=='status')redirect(stagePath(locale,'status'));
    if(result && (stage==='status'||stage==='confirmed'))state=result;
    else if(stage==='payment' && profile)state='payment';
    else if(stage!=='checkout')redirect(stagePath(locale,'checkout'));
    else state=search.invalid==='1'?'emailError':search.edit==='1'?'edit':profile??'checkout';
    if(state==='edit'||state==='emailError')query.set(state==='edit'?'edit':'invalid','1');
    if(stage==='payment'||state==='edit'||state==='emailError')back=stagePath(locale,'checkout');
    else if(stage==='checkout')back=stagePath(locale,'table');
    content=<RestaurantCheckout locale={locale} hold={hold} state={state} action={action}
      contact={{name:'Alex',email:'alex@example.com'}} method={tracked?.method} providerExpired={last?.state==='expired'} bookingReference={booking?.reference}
      lastAttemptId={last?.id} reference={state==='confirmed'?booking?.reference:tracked?.providerReference}/>;
  }
  return <Shell locale={locale} route={stage==='book'?'book':'table'} languageHref={stagePath(other,stage)+(query.size?'?'+query:'')}>
    <main id="main-content" tabIndex={-1} className={s.main} data-stage={state??stage} data-task={record?.hold.id}>
      <div className={s.top}>
        <ActionLink href={back} kind="secondary"><Icon name="chevron-left" size={16}/>{fr?'Retour':'Back'}</ActionLink>
        <div className="cp-small">Données fictives / Sample data{state&&<><br/>Paiement simulé / Simulated payment</>}</div>
      </div>
      {content}
      <script defer src="/restaurant.js"/>
    </main>
  </Shell>;
}
