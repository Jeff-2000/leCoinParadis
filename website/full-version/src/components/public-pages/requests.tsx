import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {calendarDays,shiftMonth,validDay} from '@/components/booking/calendar-dates';
import {art,bilingual} from '@/components/brand-pages/content';
import {Visual} from '@/components/brand-pages/editorial';
import {firstValue,unapproved,type Search} from '@/content/catalogue';
import type {Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import b from '@/components/brand-pages/brand.module.css';
import calendar from '@/components/booking/booking.module.css';
import s from './requests.module.css';

export function StayRequest({locale,search}: {locale:Locale;search:Search}) {
  const l=bilingual(locale);
  const today=new Date().toISOString().slice(0,10);
  const route=shellPath(locale,'nights');
  const rawArrival=firstValue(search,'arrival'), rawDeparture=firstValue(search,'departure');
  const arrival=validDay(rawArrival)&&rawArrival>=today?rawArrival:'';
  const departure=arrival&&validDay(rawDeparture)&&rawDeparture>arrival?rawDeparture:'';
  const error=Boolean(rawArrival&&!arrival||rawDeparture&&!departure);
  const query=firstValue(search,'month')+'-01';
  const floor=shiftMonth(today,0);
  const anchor=validDay(query)&&query>=floor?query:shiftMonth(arrival||today,0);
  const format=(date:string,options:Intl.DateTimeFormatOptions)=>
    new Intl.DateTimeFormat(locale==='fr'?'fr-FR':'en-GB',{...options,timeZone:'Africa/Abidjan'}).format(new Date(date));

  function url(month:string,start=arrival,end=departure) {
    const values=new URLSearchParams({month:month.slice(0,7)});
    if(start)values.set('arrival',start);
    if(end)values.set('departure',end);
    return route+'?'+values+'#calendar';
  }

  function month(first:string) {
    const title=format(first,{month:'long',year:'numeric'});
    return <section className={calendar.month} key={first} aria-label={title}>
      <h2 className="cp-heading-3">{title}</h2>
      <table className={s.days}>
        <thead><tr>{Array.from({length:7},(_,i)=><th scope="col" key={i}>
          <span className="cp-small">{format('2024-01-0'+(i+1),{weekday:'short'})}</span>
        </th>)}</tr></thead>
        <tbody>{calendarDays(first).map((week,i)=><tr key={i}>{week.map((cell,j)=>{
          if(!cell)return <td key={j}/>;
          const {date,day}=cell;
          if(date<today)return <td key={j}><span className={calendar.day} aria-disabled="true">{day}</span></td>;
          const start=!arrival||Boolean(departure)||date<=arrival;
          const selected=date===arrival||date===departure;
          const inRange=Boolean(departure&&date>arrival&&date<departure);
          return <td key={j}>
            <a className={calendar.day+' cp-label'} href={url(anchor,start?date:arrival,start?'':date)}
              aria-label={format(date,{dateStyle:'full'})}
              aria-current={selected?'date':undefined}
              data-selected={selected||undefined} data-range={inRange||undefined}>{day}</a>
          </td>;
        })}</tr>)}</tbody>
      </table>
    </section>;
  }

  const enquiry=shellPath(locale,'enquiry')+(arrival&&departure?'?'+new URLSearchParams({arrival,departure}):'')+'#demande';
  const nights=arrival&&departure?(Date.parse(departure)-Date.parse(arrival))/86_400_000:0;
  return <main id="main-content" className={b.page} tabIndex={-1}>
    <section className={b.container+' '+s.intro}>
      <Link href={shellPath(locale,'stays')} icon="arrow-left">{l('Hébergement','Stays')}</Link>
      <div className={s.composition}>
        <div className={s.lead}>
          <p className="cp-eyebrow">{l('Hébergement · Demander des dates','Stays · Request dates')}</p>
          <h1 className="cp-display-l">{arrival&&!departure?l('Quel départ ?','When will you leave?'):l('Quelle arrivée ?','When will you arrive?')}</h1>
          <Visual image={art.stays} priority/>
          <p className="cp-body">{l('Choisissez les dates de votre séjour. L’équipe vous indiquera les possibilités.','Choose the dates for your stay. The team will advise on availability.')}</p>
        </div>
        <section id="calendar" aria-label={l('Dates du séjour','Stay dates')} className={s.calendar}>
          <div className={s.calendarCard}>
            <p className="cp-eyebrow">{l('Séjour · Arrivée et départ','Stay · Arrival and departure')}</p>
            <div className={s.controls}>
              {anchor>floor&&<Link href={url(shiftMonth(anchor,-1))} icon="chevron-left">{l('Mois précédent','Previous month')}</Link>}
              <Link href={url(shiftMonth(anchor,1))} icon="chevron-right">{l('Mois suivant','Next month')}</Link>
            </div>
            <div className={s.months}>{month(anchor)}{month(shiftMonth(anchor,1))}</div>
            <form action={route+'#calendar'} className={s.inputs}>
              <label>{l('Arrivée','Arrival')}<input name="arrival" type="date" min={today} defaultValue={rawArrival||arrival}/></label>
              <label>{l('Départ','Departure')}<input name="departure" type="date" min={arrival||today} defaultValue={rawDeparture||departure}/></label>
              <button className={calendar.action+' cp-label'}>{l('Vérifier les dates','Check dates')}</button>
            </form>
            {error&&<p role="status" className={s.error}>{l('Choisissez des dates valides. Le départ doit suivre l’arrivée.','Choose valid dates. Departure must follow arrival.')}</p>}
            <p className="cp-body">{nights
              ?format(arrival,{dateStyle:'medium'})+' — '+format(departure,{dateStyle:'medium'})
              :l('Sélectionnez une date d’arrivée et une date de départ.','Select arrival and departure dates.')}</p>
            <div className={s.controls}>
              <Link href={route+'#calendar'} icon={null}>{l('Effacer les dates','Clear dates')}</Link>
              {nights>0&&<ActionLink href={enquiry}>{l('Demander une disponibilité','Ask about availability')}</ActionLink>}
            </div>
          </div>
          <div className={s.summary}>
            <h2 className="cp-heading-3">{l('Votre séjour','Your stay')}</h2>
            <dl>
              <div><dt>{l('Arrivée','Arrival')}</dt><dd>{arrival?format(arrival,{dateStyle:'medium'}):'—'}</dd></div>
              <div><dt>{l('Départ','Departure')}</dt><dd>{departure?format(departure,{dateStyle:'medium'}):'—'}</dd></div>
              <div><dt>{l('Nombre de nuits','Nights')}</dt><dd>{nights||'—'}</dd></div>
            </dl>
            <p className="cp-small">{l('Disponibilités et tarifs confirmés par l’équipe.','Our team will confirm availability and prices.')}</p>
          </div>
        </section>
      </div>
    </section>
  </main>;
}

export function Lesson({locale,kind}:{locale:Locale;kind:'piano'|'singing'}) {
  const l=bilingual(locale);
  const title=kind==='piano'?l('Piano','Piano'):l('Chant','Singing');
  const media=kind==='piano'?art.music:art.singing;
  return <main id="main-content" className={b.page} tabIndex={-1}>
    <section className={b.container+' '+s.intro}>
      <Link href={shellPath(locale,'music')} icon="arrow-left">{l('Piano et chant','Piano and singing')}</Link>
      <div className={s.composition}>
        <div className={s.lead}>
          <p className="cp-eyebrow">{l('Choisir un cours','Choose a lesson')}</p>
          <h1 className="cp-display-l">{title}</h1>
          <Visual image={media} priority/>
        </div>
        <section id="formules" aria-label={l('Formules de cours','Lesson options')} className={s.lessonOptions}>
          {(['single','package'] as const).map(format=><article key={format} className={s.lesson}>
            <span className={s.lessonIcon}><Icon name={format==='single'?'music':'calendar'} size={24}/></span>
            <div>
              <p className="cp-eyebrow">{l('Sur demande','On request')}</p>
              <h2 className="cp-heading-3">
                <Link href={shellPath(locale,'enquiry')+'?lesson='+kind+'&format='+format+'#demande'}>
                  {format==='single'?l('Séance individuelle','Single lesson'):l('Forfait de cours','Lesson package')}
                </Link>
              </h2>
              <p className="cp-small">{unapproved(locale)}</p>
            </div>
          </article>)}
        </section>
      </div>
    </section>
  </main>;
}
