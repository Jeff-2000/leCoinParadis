import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {wellnessAvailability} from '@/server/booking/wellness';
import {wellnessOffer,wellnessPilotOffer,wellnessSlugs} from '@/content/wellness-booking';
import {beautyAvailability} from '@/server/booking/beauty';
import {beautyLength,beautyOffer,beautyOptions,isCustomBeauty} from '@/content/beauty-booking';
import {treatmentPath} from '@/content/catalogue';
import {shellPath} from '@/i18n/shell-routes';
import {bookingEntry,bookingPath} from '@/i18n/restaurant-routes';
import type {Locale} from '@/i18n/locales';
import {business} from '@/config/business';
import {fixtureDeposit} from '@/server/payments/fake';
import {ActionLink,Link} from '../controls/actions';
import {Icon} from '../Icon';
import {calendarDays,shiftMonth,validDay} from '../booking/calendar-dates';
import {BookingSummary} from '../booking/Patterns';
import b from '../booking/booking.module.css';
import s from './restaurant.module.css';

const fixtureSlugs=['balayage-soin-coiffage','manucure-simple'];

export async function Appointment({locale,query,current,kind}:{
  locale:Locale;query:URLSearchParams;current?:string;kind:'beauty'|'wellness';
}) {
  const fr=locale==='fr';
  const treatment=query.get('treatment')??'';
  const wellness=kind==='wellness';
  const catalogue=wellness?'spa':'treatment';
  const entry=bookingEntry(kind);
  const item=wellness?wellnessPilotOffer(treatment):beautyOffer(treatment);
  const options=wellness?(item?[{length:''}]:[]):beautyOptions(treatment);
  if(wellness && treatment && !item){
    redirect(wellnessOffer(treatment)?treatmentPath(locale,'spa',treatment):shellPath(locale,'spa'));
  }
  const requested=query.get('length')??'';
  const option=options.find(entry=>entry.length===requested)??options[0];
  if(!wellness && item && isCustomBeauty(item,requested)){
    const parameters=new URLSearchParams({treatment});
    if(requested)parameters.set('length',requested);
    redirect(shellPath(locale,'quote')+'?'+parameters);
  }

  if(!item || !option)return <div className={s.grid}>
    <div className={s.intro}>
      <h1 className="cp-display-l">{item?item[locale]:wellness?(fr?'Choisissez votre massage':'Choose your massage'):(fr?'Choisissez votre soin':'Choose your treatment')}</h1>
      <p className="cp-body">{item?(fr?'Les créneaux de ce soin restent à confirmer.':'Appointments for this treatment are to be confirmed.'):
        (fr?'Sélectionnez un soin pour consulter les créneaux de démonstration.':'Choose a treatment to view demo appointments.')}</p>
    </div>
    <div className={s.stack}>
      {item && <ActionLink href={treatmentPath(locale,catalogue,item.slug)}>
        {fr?'Revenir au soin':'Return to treatment'}</ActionLink>}
      {(wellness?wellnessSlugs:fixtureSlugs).map(slug=>{
        const offer=wellness?wellnessPilotOffer(slug):beautyOffer(slug);
        return offer && <ActionLink kind="outline" key={slug}
          href={bookingPath(locale,entry,kind,new URLSearchParams({treatment:slug}))}>
          {offer[locale]}</ActionLink>;
      })}
      <Link href={shellPath(locale,catalogue)}>{fr?'Toutes les prestations':'All treatments'}</Link>
    </div>
  </div>;

  const {variant,dates}=wellness?await wellnessAvailability(treatment,current):await beautyAvailability(treatment,option.length,current);
  const format=fr?'fr-FR':'en-GB';
  const today=new Date().toISOString().slice(0,10);
  const desired=query.get('date')??'';
  const date=validDay(desired)?desired:[...dates.keys()][0]??today;
  const givenMonth=query.get('month')??'';
  const month=validDay(givenMonth)&&givenMonth.endsWith('-01')?givenMonth:date.slice(0,7)+'-01';
  const matchingMonth=month.slice(0,7)===date.slice(0,7);
  const slots=matchingMonth?dates.get(date)??[]:[];
  const selected=slots.find(slot=>slot.available && slot.startsAt.slice(11,16)===query.get('time'));
  const sold=matchingMonth && !slots.some(slot=>slot.available);
  const alternate=[...dates].find(([day,daySlots])=>day>date && daySlots.some(slot=>slot.available))?.[0]
    ?? [...dates].find(([,daySlots])=>daySlots.some(slot=>slot.available))?.[0];
  const duration=variant.durationMinutes+' min';
  const dayLabel=(value:string)=>new Date(value).toLocaleDateString(format,{
    timeZone:business.timeZone,weekday:'long',day:'numeric',month:'long',
  });
  const monthLabel=new Date(month).toLocaleDateString(format,{timeZone:business.timeZone,month:'long',year:'numeric'});
  const timeLabel=(value:string)=>new Date(value).toLocaleTimeString(format,{
    timeZone:business.timeZone,hour:'numeric',minute:'2-digit',hour12:!fr,
  }).replace(':',fr?' h ':':').replace(/^0(?=\d)/,'').toLowerCase();
  const href=(day:string,length=option.length,extra?:Record<string,string>)=>{
    const state=new URLSearchParams({treatment,length,date:day,...extra});
    if(!length)state.delete('length');
    return bookingPath(locale,entry,kind,state);
  };
  const money=(amount:number)=>amount.toLocaleString(format)+' FCFA';
  const total=variant.priceXof;
  const deposit=fixtureDeposit(total,business.depositPercent);
  const selection=option.length?' · '+beautyLength(locale,option.length):'';

  return <div className={s.grid+' '+s.salon}>
    <div className={s.intro}>
      <h1 className="cp-display-l">{wellness?(fr?'Votre massage':'Your massage'):(fr?'Votre rendez-vous':'Your appointment')}</h1>
      <p className="cp-body">{item[locale]}{selection} · {duration}</p>
      {options.length>1 && <nav className={s.lengths} aria-label={fr?'Longueur des cheveux':'Hair length'}>
        {options.map(({length})=><ActionLink kind="outline" key={length} href={href(date,length,{month})}
          aria-current={length===option.length?'true':undefined}>{beautyLength(locale,length)}</ActionLink>)}
      </nav>}
      <Link href={wellness?bookingPath(locale,entry,kind,new URLSearchParams({choose:'1'})):shellPath(locale,catalogue)}>
        {wellness?(fr?'Changer de massage':'Change massage'):(fr?'Changer de soin':'Change treatment')}
      </Link>
    </div>
    <div className={s.stack}>
      {query.has('issue') && <p role="alert">{fr?'Ce créneau est indisponible. Choisissez une autre heure.':'This appointment is unavailable. Choose another time.'}</p>}
      {sold && <div className={b.panel} role="status">
        <strong>{fr?'Aucun créneau ce jour':'No appointments on this date'}</strong>
        {alternate && <ActionLink href={href(alternate)}>{fr?'Autre date':'Alternative date'} · {dayLabel(alternate)}</ActionLink>}
      </div>}
      <div className={s.picker}>
        <section className={s.month}>
          <h2 className="cp-eyebrow">{fr?'Choisissez une date':'Choose a date'}</h2>
          <div className={s.row}>
            <a className={b.round} aria-label={fr?'Mois précédent':'Previous month'}
              href={href(date,option.length,{month:shiftMonth(month,-1)})}><Icon name="chevron-left"/></a>
            <strong className="cp-body-strong">{monthLabel}</strong>
            <a className={b.round} aria-label={fr?'Mois suivant':'Next month'}
              href={href(date,option.length,{month:shiftMonth(month,1)})}><Icon name="chevron-right"/></a>
          </div>
          <div className={s.days}>
            {[...(fr?'LMMJVSD':'MTWTFSS')].map((letter,i)=><small key={i} aria-hidden="true">{letter}</small>)}
            {calendarDays(month).flat().map((cell,i)=>{
              if(!cell)return <span key={i}/>;
              const available=dates.get(cell.date)?.some(slot=>slot.available)??false;
              return <a key={i} className={b.day} data-date={cell.date} data-full={!available}
                aria-current={cell.date===date?'date':undefined} href={href(cell.date)}
                aria-label={dayLabel(cell.date)+(available?'':fr?' · indisponible':' · unavailable')}>{cell.day}</a>;
            })}
          </div>
          <p className="cp-small">{fr?'Barré : complet ou fermé':'Crossed out means full or closed'}</p>
        </section>
        {slots.length>0 && <div className={s.times}>
          {slots.map(slot=>slot.available?
            <a key={slot.startsAt} className={b.slot+' cp-label'} data-time={slot.startsAt.slice(11,16)}
              href={href(date,option.length,{time:slot.startsAt.slice(11,16)})}
              aria-current={selected===slot?'true':undefined}>{timeLabel(slot.startsAt)}</a>:
            <span key={slot.startsAt} className={b.slot} aria-label={timeLabel(slot.startsAt)+(fr?' · indisponible':' · unavailable')}>
              {timeLabel(slot.startsAt)}</span>)}
        </div>}
      </div>
      <form className={s.stack} action={'/'+locale+'/reservation-action'} method="post">
        <input type="hidden" name="service" value={kind}/>
        <input type="hidden" name="treatment" value={treatment}/>
        <input type="hidden" name="length" value={option.length}/>
        <input type="hidden" name="date" value={date}/>
        <input type="hidden" name="startsAt" value={selected?.startsAt??''}/>
        <input type="hidden" name="windowId" value={selected?.windowId??''}/>
        <input type="hidden" name="current" value={current??''}/>
        <input type="hidden" name="requestKey" value={randomUUID()}/>
        <button type="submit" className={s.choice+' cp-label'} name="intent" value="reserve" disabled={!selected}>
          <span className={b.disk}><Icon name="calendar"/></span>
          <span>
            {selected && <strong className="cp-heading-3">{dayLabel(date)} · {timeLabel(selected.startsAt)}</strong>}
            <span>{selected?(fr?'Continuer':'Continue'):(fr?'Choisissez un horaire':'Choose a time')}</span>
          </span>
          <Icon name="arrow-right"/>
        </button>
      </form>
      <BookingSummary locale={locale} rows={[
        {icon:wellness?'sparkle':'scissors',label:item[locale],value:duration+selection},
        ...(selected?[{icon:'calendar',label:dayLabel(date),value:timeLabel(selected.startsAt)}]:[]),
      ]} depositLabel={fr?'Acompte (30 %)':'Deposit (30%)'}
        amounts={{total:money(total),deposit:money(deposit),balance:money(total-deposit)}}/>
    </div>
  </div>;
}
