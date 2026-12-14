import {randomUUID} from 'node:crypto';
import {art} from '@/components/brand-pages/content';
import {calendarDays,shiftMonth,validDay} from '@/components/booking/calendar-dates';
import {BookingSummary} from '@/components/booking/Patterns';
import {Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {business} from '@/config/business';
import {stayLimits,stayRoom,stayRooms} from '@/content/expanded-fixtures';
import type {Locale} from '@/i18n/locales';
import {bookingPath} from '@/i18n/restaurant-routes';
import {shellPath} from '@/i18n/shell-routes';
import {fixtureDeposit} from '@/server/payments/fake';
import {stayAvailability,stayDates,stayNights} from '@/server/booking/stay';
import type {RecordView} from '@/server/booking/visit';
import {dayLabel,fullDate,money} from './format';
import {ChoiceLink,ChoiceSubmit,JourneyLayout,Notice,Panel} from './Journey';
import b from '@/components/booking/booking.module.css';
import r from '@/components/restaurant/restaurant.module.css';
import s from './journeys.module.css';

const day=86_400_000;

export async function StayBooking({locale,query,current,record}:{
  locale:Locale;query:URLSearchParams;current?:string;record?:RecordView|null;
}) {
  const fr=locale==='fr';
  const l=(a:string,c:string)=>fr?a:c;
  const today=new Date().toISOString().slice(0,10);
  const room=stayRoom(query.get('room')??'')??stayRooms[0];
  const guests=Math.min(9,Math.max(1,Number(query.get('guests'))||2));
  const rawArrival=query.get('arrival')??'',rawDeparture=query.get('departure')??'';
  const arrival=validDay(rawArrival)&&rawArrival>today?rawArrival:'';
  const departure=arrival&&validDay(rawDeparture)&&rawDeparture>arrival?rawDeparture:'';
  const invalid=Boolean((rawArrival&&!arrival)||(rawDeparture&&!departure));
  const monthParam=(query.get('month')??'')+'-01';
  const floor=shiftMonth(today,0);
  const anchor=validDay(monthParam)&&monthParam>=floor?monthParam:shiftMonth(arrival||today,0);
  const state=(extra:Record<string,string|undefined>)=>{
    const next=new URLSearchParams({room:room.key,guests:String(guests)});
    if(arrival)next.set('arrival',arrival);
    if(departure)next.set('departure',departure);
    next.set('month',anchor.slice(0,7));
    for(const [key,value] of Object.entries(extra)){
      if(value===undefined)next.delete(key);else next.set(key,value);
    }
    return bookingPath(locale,'stay','stay',next);
  };

  // Availability for the two visible months, to strike sold-out nights on the calendar.
  const visible=Array.from({length:62},(_,i)=>new Date(Date.parse(anchor+'T00:00:00Z')+i*day).toISOString().slice(0,10))
    .filter(date=>date>today);
  const nightly=new Map((await stayNights(room.key,visible,current)).map(night=>[night.date,night]));
  const view=arrival&&departure?await stayAvailability({room:room.key,arrival,departure,guests},current):null;
  const nights=arrival&&departure?stayDates(arrival,departure)?.length??0:0;

  function month(first:string) {
    const title=new Date(first).toLocaleDateString(fr?'fr-FR':'en-GB',{timeZone:business.timeZone,month:'long',year:'numeric'});
    return <section className={r.month} key={first} aria-label={title}>
      <h2 className="cp-eyebrow">{title}</h2>
      <div className={r.days}>
        {[...(fr?'LMMJVSD':'MTWTFSS')].map((letter,i)=><small key={i} aria-hidden="true">{letter}</small>)}
        {calendarDays(first).flat().map((cell,i)=>{
          if(!cell)return <span key={i} aria-hidden="true"/>;
          const night=nightly.get(cell.date);
          if(cell.date<=today||!night?.windowId)return <span key={i} aria-disabled="true" data-closed=""
            aria-label={dayLabel(locale,cell.date)+l(' · indisponible',' · unavailable')}>{cell.day}</span>;
          const startNew=!arrival||Boolean(departure)||cell.date<=arrival;
          const selected=cell.date===arrival||cell.date===departure;
          const inRange=Boolean(departure&&cell.date>arrival&&cell.date<departure);
          return <a key={i} className={b.day} href={state(startNew?{arrival:cell.date,departure:undefined}:{departure:cell.date})+'#sejour'}
            data-date={cell.date} data-full={!night.available||undefined} data-range={inRange||undefined}
            aria-current={selected?'true':undefined}
            aria-label={dayLabel(locale,cell.date)+(cell.date===arrival?l(' · arrivée choisie',' · chosen arrival'):cell.date===departure?l(' · départ choisi',' · chosen departure'):inRange?l(' · dans votre séjour',' · in your stay'):'')+(night.available?'':l(' · nuit complète',' · night full'))}>{cell.day}</a>;
        })}
      </div>
    </section>;
  }

  const sold=view?.status==='sold'?view.sold:[];
  const title=!arrival?l('Quand arrivez-vous ?','When will you arrive?'):!departure?l('Quel départ ?','When will you leave?'):
    view?.status==='sold'?(sold.length===1?l('La nuit du '+dayLabel(locale,sold[0]!,'short')+' est complète.','The night of '+dayLabel(locale,sold[0]!,'short')+' is full.')
      :l('Certaines nuits sont complètes.','Some nights are full.')):
    view?.status==='occupancy'?l('Trop de voyageurs pour cette chambre','Too many guests for this room'):
    view?.status==='too_long'?l('Un long séjour se prépare sur devis','Longer stays are quoted'):l('Votre séjour','Your stay');
  const total=view&&'totalXof' in view?view.totalXof??0:0;
  const deposit=total?fixtureDeposit(total,business.depositPercent):0;
  const bookable=view?.status==='available';
  const quoteHref=shellPath(locale,'quote')+'?'+new URLSearchParams({service:'stay',
    ...(arrival&&departure?{arrival,departure}:{}),guests:String(guests)});

  return <JourneyLayout eyebrow={arrival&&departure?fullDate(locale,arrival)+' → '+fullDate(locale,departure):l('Hébergement · Arrivée et départ','Stay · Arrival and departure')}
    title={title} image={art.stays}
    lead={<p>{view?.status==='sold'?l('Aucune nuit n’est retenue. ','No night has been held. ')+
      l((nights-sold.length)+' autres nuits sont libres.',(nights-sold.length)+' other nights are free.'):
      l('Le départ n’est pas compté comme une nuit. Tarifs et stock fictifs.','The departure day is not charged as a night. Sample rates and rooms.')}</p>}>
    {query.has('price') && <Notice tone="warning" title={l('Le total a changé','The total has changed')} focus>
      {l('Aucune nuit n’a été retenue. Vérifiez le nouveau montant avant de continuer.','No night was held. Check the new amount before continuing.')}</Notice>}
    {query.get('issue')==='occupancy' && <Notice tone="error" title={l('Capacité dépassée','Room capacity exceeded')} focus>
      {l('Choisissez une chambre plus grande ou moins de voyageurs.','Choose a larger room or fewer guests.')}</Notice>}
    {query.get('issue')==='1' && <Notice tone="warning" title={l('Ces nuits ne sont plus toutes disponibles','These nights are no longer all available')} focus>
      {l('Aucune nuit n’a été retenue. Choisissez d’autres dates.','No night was held. Choose other dates.')}</Notice>}
    {invalid && <Notice tone="error" title={l('Dates invalides','Invalid dates')}>{l('Le départ doit suivre l’arrivée.','Departure must follow arrival.')}</Notice>}

    <Panel title={l('Chambre','Room')}>
      <nav className={s.segmented} aria-label={l('Chambre','Room')}>
        {stayRooms.map(item=><a key={item.key} href={state({room:item.key})} aria-current={item.key===room.key?'true':undefined}>
          {item[locale]} · {l('jusqu’à ','up to ')}{item.maxGuests}</a>)}
      </nav>
      <nav className={s.segmented} aria-label={l('Voyageurs','Guests')}>
        {[1,2,3,4].map(count=><a key={count} href={state({guests:String(count)})} aria-current={count===guests?'true':undefined}
          aria-label={count+l(' voyageur',' guest')+(count>1?'s':'')}>{count} <Icon name="users" size={16}/></a>)}
      </nav>
    </Panel>

    <section id="sejour" className={b.panel+' '+s.panel+' '+s.calendar} aria-label={l('Séjour · Arrivée et départ','Stay · Arrival and departure')}>
      <div className={s.stack}>
        <div className={r.row}>
          {anchor>floor?<a className={b.round} href={state({month:shiftMonth(anchor,-1).slice(0,7)})} aria-label={l('Mois précédent','Previous month')}>
            <Icon name="chevron-left"/></a>:<span/>}
          <a className={b.round} href={state({month:shiftMonth(anchor,1).slice(0,7)})} aria-label={l('Mois suivant','Next month')}>
            <Icon name="chevron-right"/></a>
        </div>
        <div className={s.months}>{month(anchor)}{month(shiftMonth(anchor,1))}</div>
        <p className="cp-small">{l('Barré : nuit complète pour cette chambre','Crossed out: night full for this room')}</p>
        <form method="get" action={bookingPath(locale,'stay','stay')+'#sejour'} className={s.form+' '+s.row}>
          <input type="hidden" name="room" value={room.key}/>
          <input type="hidden" name="guests" value={guests}/>
          <label>{l('Arrivée','Arrival')}<input type="date" name="arrival" min={today} defaultValue={arrival}/></label>
          <label>{l('Départ','Departure')}<input type="date" name="departure" min={arrival||today} defaultValue={departure}/></label>
          <button className={b.action+' cp-label'}>{l('Vérifier les dates','Check dates')}</button>
        </form>
        {(arrival||departure)&&<Link href={state({arrival:undefined,departure:undefined})} icon={null}>{l('Effacer les dates','Clear dates')}</Link>}
      </div>
    </section>

    {view && 'nights' in view && <Panel title={l('Détail du séjour','Stay breakdown')}>
      <ul className={s.lines}>
        {(view.nights??[]).map(night=><li key={night.date} data-state={night.available?undefined:'unavailable'}>
          <span>{l('Nuit du ','Night of ')}{dayLabel(locale,night.date)}</span>
          <strong>{night.available?money(locale,night.priceXof):l('Complète','Full')}</strong>
        </li>)}
      </ul>
      {view.status==='available'&&<BookingSummary locale={locale} rows={[
        {icon:'bed',label:room[locale],value:nights+l(' nuits',' nights')+' · '+guests+l(' voyageur(s)',' guest(s)')},
      ]} depositLabel={l('Acompte (30 %)','Deposit (30%)')}
        amounts={{total:money(locale,total),deposit:money(locale,deposit),balance:money(locale,total-deposit)}}/>}
    </Panel>}

    {view?.status==='too_long' && <Notice tone="info" title={l('Au-delà de '+stayLimits.maxNights+' nuits','More than '+stayLimits.maxNights+' nights')}>
      {l('La réservation en ligne couvre jusqu’à '+stayLimits.maxNights+' nuits. Demandez un séjour sur mesure.','Online booking covers up to '+stayLimits.maxNights+' nights. Request a tailored stay.')}</Notice>}

    {arrival&&departure&&<form className={s.stack} action={'/'+locale+'/reservation-action'} method="post">
      <input type="hidden" name="service" value="stay"/>
      <input type="hidden" name="room" value={room.key}/>
      <input type="hidden" name="arrival" value={arrival}/>
      <input type="hidden" name="departure" value={departure}/>
      <input type="hidden" name="guests" value={guests}/>
      <input type="hidden" name="expectedTotal" value={total}/>
      <input type="hidden" name="current" value={current??''}/>
      <input type="hidden" name="requestKey" value={randomUUID()}/>
      <ChoiceSubmit value="reserve" disabled={!bookable} icon="calendar-check"
        eyebrow={fullDate(locale,arrival)+' → '+fullDate(locale,departure)}
        title={bookable?l('Réserver ce séjour','Book this stay'):l('Indisponible','Unavailable')}
        detail={bookable?money(locale,total)+' · '+l('acompte ','deposit ')+money(locale,deposit):undefined}/>
    </form>}

    {view && 'rooms' in view && view.status!=='available' && (view.rooms??[]).filter(item=>item.available&&item.fits).map(item=>{
      const other=stayRoom(item.room)!;
      return <ChoiceLink key={item.room} href={state({room:item.room})} icon="bed"
        eyebrow={l('Autre chambre','Other room')} title={other[locale]} detail={money(locale,item.totalXof)+l(' pour ces dates',' for these dates')}/>;
    })}
    {view && 'shifted' in view && (view.shifted??[]).map(option=><ChoiceLink key={option.arrival} icon="calendar"
      href={state({arrival:option.arrival,departure:option.departure})}
      eyebrow={l('Dates proches','Nearby dates')} title={dayLabel(locale,option.arrival,'short')+' – '+dayLabel(locale,option.departure,'short')}
      detail={money(locale,option.totalXof)+(total&&option.totalXof!==total?(fr?' au lieu de ':' instead of ')+money(locale,total):'')}/>)}
    <ChoiceLink href={quoteHref} icon="document" eyebrow={l('Sur mesure','Tailored')}
      title={l('Demander un séjour sur mesure','Request a tailored stay')}
      detail={l('Devis sans engagement · aucune nuit retenue','No-obligation quote · nothing held')}/>
    {record?.hold && current && <p className="cp-small">{l('Un séjour est déjà retenu. Le valider remplacera l’ancien.','A stay is already held. Booking replaces it.')}</p>}
  </JourneyLayout>;
}
