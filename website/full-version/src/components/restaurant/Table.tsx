import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {calendarDays,shiftMonth,validDay} from '../booking/calendar-dates';
import {BookingSummary} from '../booking/Patterns';
import {ActionLink} from '../controls/actions';
import {Icon} from '../Icon';
import type {Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import {stagePath} from '@/i18n/restaurant-routes';
import {business} from '@/config/business';
import {fixtureDeposit} from '@/server/payments/fake';
import {restaurantAvailability} from '@/server/booking/restaurant';
import b from '../booking/booking.module.css';
import s from './restaurant.module.css';

type Props={locale:Locale;query:URLSearchParams;group:boolean;token:string;current?:string};
export async function Table({locale,query,group,token,current}:Props){
  const {slots,maxParty,priceXof}=await restaurantAvailability(token,current);
  const fr=locale==='fr';
  const party=Number(query.get('party'));
  const size=Number.isInteger(party)&&party>0&&party<=999?party:group?maxParty+1:2;
  const guests=size+' '+(fr?'personne':'guest')+(size>1?'s':'');
  const table=stagePath(locale,'table');
  if(!group && size>maxParty)redirect(stagePath(locale,'group')+'?'+query);
  if(!slots.length)return <h1>{fr?'Aucune date proposée':'No dates available'}</h1>;
  const desired=query.get('date');
  const month=query.get('month')||'';
  const selected=slots.find(slot=>slot.date===desired)?.date ?? slots.find(slot=>slot.remaining>=size)?.date ?? slots[0]!.date;
  const first=validDay(month)&&month.endsWith('-01')?month:selected.slice(0,7)+'-01';
  const showingSelection=first.slice(0,7)===selected.slice(0,7);
  const onDay=slots.filter(slot=>showingSelection&&slot.date===selected);
  const time=onDay.find(slot=>slot.time===query.get('time')&&slot.remaining>=size);
  const clock=(value:string)=>new Date(selected+'T'+value+':00Z').toLocaleTimeString(fr?'fr-FR':'en-US',{timeZone:business.timeZone,hour:'numeric',minute:'2-digit'}).replace(':',fr?' h ':':').toLowerCase();
  const label=(date:string,day=false)=>new Date(date).toLocaleDateString(fr?'fr-FR':'en-GB',{timeZone:business.timeZone,day:day?'numeric':undefined,month:'long',year:'numeric'});
  const href=(date:string,count=size,hour='',page='')=>{
    const params=new URLSearchParams({date,party:String(count)});
    if(hour)params.set('time',hour);
    if(page)params.set('month',page);
    return table+'?'+params;
  };
  const total=priceXof*size;
  const deposit=fixtureDeposit(total,business.depositPercent);
  const money=(amount:number)=>amount.toLocaleString(fr?'fr-FR':'en-GB')+' FCFA';
  const full=showingSelection&&!onDay.some(slot=>slot.remaining>=size);
  const alternative=slots.find(slot=>slot.remaining>=size && slot.date>selected)??slots.find(slot=>slot.remaining>=size);
  if(!group && query.get('choose')==='1')return <div className={s.grid}>
    <div className={s.intro}>
      <span className="cp-eyebrow">{fr?'Réservation':'Booking'}</span>
      <h1 className="cp-display-l">{fr?'Votre groupe':'Your party'}</h1>
      <p>{money(priceXof)} {fr?'par personne':'per guest'}</p>
    </div>
    <div className={s.stack}>
      {Array.from({length:maxParty+1},(_,i)=>i+1).map(count=>
        <a key={count} href={href(selected,count)} className={s.choice} aria-current={size===count?'true':undefined}>
          <Icon name="sparkle"/>
          <span><small className="cp-eyebrow">{count>maxParty?(fr?'Devis':'Quote'):(fr?'Réservation':'Booking')}</small>
            <strong className="cp-heading-2">{String(count).padStart(2,'0')}{count>maxParty?' +':''}</strong>
            {fr?'personne':'guest'}{count>1?'s':''}
          </span><Icon name="arrow-right"/>
        </a>)}
    </div>
  </div>;
  const quote=new URLSearchParams({party:String(size),date:selected});
  if(onDay.some(slot=>slot.time===query.get('time')))quote.set('time',query.get('time')!);
  return <div className={s.grid}>
    <div className={s.intro}>
      <span className="cp-eyebrow">{fr?'Réservation':'Booking'}</span>
      <h1 className="cp-display-l">{group?(fr?'Grande table':'Large party'):(fr?'Votre table':'Your table')}</h1>
      <p className="cp-body">{guests}</p>
    </div>
    {group?<div className={b.panel}>
      <Icon name="users" size={32}/><h2 className="cp-heading-2">{label(selected,true)}</h2>
      <p>{fr?'Demandez un devis pour votre groupe. Aucun créneau ne sera bloqué.':'Request a group quote. No seating will be held.'}</p>
      <ActionLink href={shellPath(locale,'quote')+'?'+quote+'#demande'}>{fr?'Demander un devis':'Request a quote'}</ActionLink>
      <ActionLink kind="outline" href={href(selected,maxParty)}>{fr?'Modifier le groupe':'Change party size'}</ActionLink>
    </div>:<div className={s.stack}>
      {query.has('issue')&&<p role="alert">{fr?'La disponibilité a changé. Choisissez un autre horaire.':'Availability changed. Choose another time.'}</p>}
      <div className={s.picker}>
        <section className={s.month}>
          <h2 className="cp-eyebrow">{fr?'Choisissez une date':'Choose a date'}</h2>
          <div className={s.row}>
            {[-1,0,1].map(delta=>delta===0?<strong key={0} className="cp-body-strong">{label(first)}</strong>:
            <a key={delta} className={b.round} href={href(selected,size,'',shiftMonth(first,delta))}
              aria-label={delta<0?(fr?'Mois précédent':'Previous month'):(fr?'Mois suivant':'Next month')}><Icon name={delta<0?'chevron-left':'chevron-right'}/></a>)}
          </div>
          <div className={s.days}>
            {[...(fr?'LMMJVSD':'MTWTFSS')].map((item,i)=><small key={i} aria-hidden="true">{item}</small>)}
            {calendarDays(first).flat().map((cell,i)=>{
              if(!cell)return <span key={i}/>;
              const available=slots.filter(slot=>slot.date===cell.date);
              const sold=available.every(slot=>slot.remaining<size);
              return available.length?<a key={i} className={b.day} data-date={cell.date} data-full={sold}
                href={href(cell.date)} aria-current={cell.date===selected?'date':undefined}
                aria-label={label(cell.date,true)+(sold?(fr?' · complet':' · sold out'):'')}>{cell.day}</a>:<span key={i}>{cell.day}</span>;
            })}
          </div>
          <p className="cp-small">{fr?'Barré : complet ou fermé':'Crossed out means full or closed'}</p>
        </section>
        <div className={s.times}>
          {!showingSelection&&<span className="cp-small">{fr?'Choisir une date':'Select a date'}</span>}
          {onDay.map(slot=>slot.remaining<size?<span key={slot.id} className={b.slot}>{clock(slot.time)}</span>:
          <a key={slot.id} data-time={slot.time} aria-current={slot===time?'true':undefined} className={b.slot+' cp-label'} href={href(selected,size,slot.time)}>{clock(slot.time)}</a>)}
        </div>
      </div>
      {full&&<div role="status" className={b.panel}><strong>{fr?'Complet pour ce groupe':'Sold out for this party'}</strong>
        {alternative&&<ActionLink href={href(alternative.date)}>{fr?'Autre date':'Alternative'} · {label(alternative.date,true)}</ActionLink>}</div>}
      <a href={href(selected,size,time?.time)+'&choose=1'} className={s.choice}>
        <Icon name="sparkle"/><span><small className="cp-eyebrow">{fr?'Réservation':'Booking'}</small>
        <strong className="cp-heading-2">{Array.from({length:maxParty},(_,i)=>String(i+1).padStart(2,'0')).join(' · ')}</strong>
        {fr?'Modifier le groupe':'Change party size'}</span><Icon name="arrow-right"/>
      </a>
      <form className={s.party} action={table}>
        <input type="hidden" name="date" value={selected}/>
        <label htmlFor="party" className="cp-label"><Icon name="users"/> {fr?'Convives':'Guests'}</label>
        <div className={s.counter}>
          {size>1&&<a className={b.round} aria-label={fr?'Retirer un convive':'Remove guest'} href={href(selected,size-1)}><Icon name="minus"/></a>}
          <input id="party" type="number" name="party" required min="1" max="999" defaultValue={size}/>
          <a className={b.round} aria-label={fr?'Ajouter un convive':'Add guest'} href={href(selected,size+1)}><Icon name="plus"/></a>
        </div>
        <button className={b.slot+' cp-label'}>{fr?'Appliquer':'Apply'}</button>
      </form>
      {showingSelection&&<BookingSummary locale={locale} depositLabel={fr?'Acompte ('+business.depositPercent+' %)':'Deposit ('+business.depositPercent+'%)'} rows={[{icon:'calendar',label:'Restaurant',value:label(selected,true)+(time?' · '+clock(time.time):'')},{icon:'users',label:guests,value:money(priceXof)+(fr?' / convive':' / guest')}]}
        amounts={{total:money(total),deposit:money(deposit),balance:money(total-deposit)}}/>}
      <form method="post" action={'/'+locale+'/reservation-action'} className={s.stack}>
        <input type="hidden" name="current" value={current??''}/>
        <input type="hidden" name="quantity" value={size}/>
        <input type="hidden" name="requestKey" value={randomUUID()}/>
        <input type="hidden" name="windowId" value={time?.id??''}/>
        <button className={b.action+' cp-label'} disabled={!time} name="intent" value="reserve">
          {time?(fr?'Continuer':'Continue'):(fr?'Choisissez un horaire':'Choose a time')}<Icon name="arrow-right"/>
        </button>
      </form>
    </div>}
  </div>;
}
