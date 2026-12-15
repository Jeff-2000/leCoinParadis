import {calendarDays,shiftMonth,validDay} from '@/components/booking/calendar-dates';
import {Icon} from '@/components/Icon';
import {business} from '@/config/business';
import type {Locale} from '@/i18n/locales';
import {dayLabel,timeLabel} from './format';
import b from '@/components/booking/booking.module.css';
import r from '@/components/restaurant/restaurant.module.css';

export type Slot={windowId:string;startsAt:string;available:boolean};

// The established month + time picker (343:2, D1, D3) as ordinary links.
export function pickDate(dates:Map<string,Slot[]>,query:URLSearchParams) {
  const desired=query.get('date')??'';
  const date=validDay(desired)?desired:[...dates].find(([,slots])=>slots.some(slot=>slot.available))?.[0]??
    new Date().toISOString().slice(0,10);
  const given=query.get('month')??'';
  const month=validDay(given+'-01')?given+'-01':validDay(given)&&given.endsWith('-01')?given:date.slice(0,7)+'-01';
  const slots=month.slice(0,7)===date.slice(0,7)?dates.get(date)??[]:[];
  const selected=slots.find(slot=>slot.available && slot.startsAt.slice(11,16)===query.get('time'));
  return {date,month,slots,selected};
}

export function SlotPicker({locale,dates,date,month,slots,selected,href}:{
  locale:Locale;dates:Map<string,Slot[]>;date:string;month:string;slots:Slot[];selected?:Slot;
  href:(extra:Record<string,string>)=>string;
}) {
  const fr=locale==='fr';
  const monthLabel=new Date(month).toLocaleDateString(fr?'fr-FR':'en-GB',{timeZone:business.timeZone,month:'long',year:'numeric'});
  return <div className={r.picker}>
    <section className={r.month}>
      <h2 className="cp-eyebrow">{fr?'Choisissez une date':'Choose a date'}</h2>
      <div className={r.row}>
        <a className={b.round} aria-label={fr?'Mois précédent':'Previous month'} href={href({date,month:shiftMonth(month,-1).slice(0,7)})}><Icon name="chevron-left"/></a>
        <strong className="cp-body-strong">{monthLabel}</strong>
        <a className={b.round} aria-label={fr?'Mois suivant':'Next month'} href={href({date,month:shiftMonth(month,1).slice(0,7)})}><Icon name="chevron-right"/></a>
      </div>
      <div className={r.days}>
        {[...(fr?'LMMJVSD':'MTWTFSS')].map((letter,i)=><small key={i} aria-hidden="true">{letter}</small>)}
        {calendarDays(month).flat().map((cell,i)=>{
          if(!cell)return <span key={i} aria-hidden="true"/>;
          const available=dates.get(cell.date)?.some(slot=>slot.available)??false;
          return <a key={i} className={b.day} data-date={cell.date} data-full={!available}
            aria-current={cell.date===date?'date':undefined} href={href({date:cell.date,month:month.slice(0,7)})}
            aria-label={dayLabel(locale,cell.date)+(available?'':fr?' · indisponible':' · unavailable')}>{cell.day}</a>;
        })}
      </div>
      <p className="cp-small">{fr?'Barré : complet ou fermé':'Crossed out means full or closed'}</p>
    </section>
    {slots.length>0 && <div className={r.times}>
      {slots.map(slot=>slot.available?
        <a key={slot.startsAt} className={b.slot+' cp-label'} data-time={slot.startsAt.slice(11,16)}
          href={href({date,month:month.slice(0,7),time:slot.startsAt.slice(11,16)})}
          aria-current={selected===slot?'true':undefined}>{timeLabel(locale,slot.startsAt)}</a>:
        <span key={slot.startsAt} className={b.slot} aria-label={timeLabel(locale,slot.startsAt)+(fr?' · indisponible':' · unavailable')}>
          {timeLabel(locale,slot.startsAt)}</span>)}
    </div>}
  </div>;
}
