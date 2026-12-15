import {randomUUID} from 'node:crypto';
import {art} from '@/components/brand-pages/content';
import {BookingSummary,CreditMeter} from '@/components/booking/Patterns';
import {Link} from '@/components/controls/actions';
import {business} from '@/config/business';
import {disciplines,lessonFixtures,type Discipline} from '@/content/expanded-fixtures';
import type {Locale} from '@/i18n/locales';
import {bookingPath} from '@/i18n/restaurant-routes';
import {accountPath} from '@/i18n/account-routes';
import {shellPath} from '@/i18n/shell-routes';
import {isDiscipline,lessonAvailability,planSeries} from '@/server/booking/lesson';
import {fixtureDeposit} from '@/server/payments/fake';
import {dayLabel,money,when} from './format';
import {ChoiceLink,ChoiceSubmit,JourneyLayout,Notice,Panel} from './Journey';
import {pickDate,SlotPicker} from './SlotPicker';
import s from './journeys.module.css';

export function parseSwaps(value:string|null) {
  const swaps:Record<string,string>={};
  for(const pair of (value??'').split(',')){
    const [from,to='']=pair.split('=');
    if(from && /^\d{4}-\d{2}-\d{2}$/.test(from) && (to==='' || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(to)))
      swaps[from]=to?to+':00.000Z':'';
  }
  return swaps;
}
const encodeSwaps=(swaps:Record<string,string>)=>Object.entries(swaps).map(([k,v])=>k+'='+v.slice(0,16)).join(',');

export async function LessonBooking({locale,query,current}:{locale:Locale;query:URLSearchParams;current?:string;token:string}) {
  const fr=locale==='fr';
  const l=(a:string,c:string)=>fr?a:c;
  const discipline=query.get('discipline');
  const format=query.get('format');
  const mode=query.get('mode');
  const go=(params:Record<string,string|undefined>)=>{
    const next=new URLSearchParams();
    for(const [key,value] of Object.entries({discipline:discipline??undefined,format:format??undefined,mode:mode??undefined,...params}))
      if(value)next.set(key,value);
    return bookingPath(locale,'lesson','lesson',next);
  };
  const image=discipline==='singing'?art.singing:art.music;
  const credits=accountPath(locale,'lessons');

  if(!isDiscipline(discipline))return <JourneyLayout eyebrow={l('Piano et chant · Aperçu privé','Piano and singing · Private preview')}
    title={l('Quel cours ?','Which lesson?')} image={art.music}
    lead={<p>{l('Cours individuels et forfaits fictifs pour la revue privée.','Sample single lessons and packages for the private review.')}</p>}>
    {disciplines.map(item=><ChoiceLink key={item} href={go({discipline:item,format:undefined,mode:undefined})}
      icon={item==='piano'?'piano':'mic'} eyebrow={l('Choisir un cours','Choose a lesson')} title={lessonFixtures[item][locale]}
      detail={l('À partir de ','From ')+money(locale,lessonFixtures[item].singleXof)}/>)}
    <ChoiceLink href={credits} icon="ticket" eyebrow={l('Forfait en cours','Existing package')} title={l('Utiliser mes cours restants','Use my remaining lessons')}/>
  </JourneyLayout>;

  const fixture=lessonFixtures[discipline as Discipline];
  const name=fixture[locale];
  const deposit=(amount:number)=>fixtureDeposit(amount,business.depositPercent);
  const pack=fixture.package;

  if(format!=='single' && format!=='package')return <JourneyLayout eyebrow={name} title={l('Cours ou forfait ?','Lesson or package?')} image={image}
    lead={<p>{l('45 minutes par cours. Montants, nombre de séances et validité fictifs.','45 minutes per lesson. Sample prices, session counts and validity.')}</p>}>
    <ChoiceLink href={go({format:'single'})} icon={discipline==='piano'?'piano':'mic'} eyebrow={name+' · 1 '+l('cours','lesson')}
      title={l('Séance individuelle','Single lesson')} detail={money(locale,fixture.singleXof)}/>
    <ChoiceLink href={go({format:'package'})} icon="calendar" eyebrow={name+' · '+pack.sessions+l(' cours',' lessons')}
      title={l('Forfait de cours','Lesson package')} detail={money(locale,pack.priceXof)+' · '+l('valable ','valid ')+pack.validityDays+l(' jours',' days')}/>
    <Link href={go({discipline:undefined,format:undefined})} icon="arrow-left">{l('Changer de cours','Change lesson')}</Link>
  </JourneyLayout>;

  if(format==='package' && mode!=='recurring' && mode!=='flexible')return <JourneyLayout eyebrow={name+' · '+pack.sessions+l(' cours',' lessons')}
    title={l('Comment planifier ?','How would you like to schedule?')} image={image}
    lead={<p>{l('Les crédits sont créés après la vérification de l’acompte.','Credits are created once the deposit is verified.')}</p>}>
    <ChoiceLink href={go({mode:'recurring'})} icon="calendar" eyebrow={l('Récurrent','Recurring')}
      title={l('Même jour chaque semaine','Same day every week')} detail={pack.sessions+l(' dates proposées, conflits signalés',' dates planned, conflicts shown')}/>
    <ChoiceLink href={go({mode:'flexible'})} icon="ticket" eyebrow={l('Flexible','Flexible')}
      title={l('Premier cours maintenant','First lesson now')} detail={l('Les autres cours se réservent plus tard','Book the others later')}/>
    <Link href={go({format:undefined,mode:undefined})} icon="arrow-left">{l('Modifier mon choix','Change my choice')}</Link>
  </JourneyLayout>;

  const {dates}=await lessonAvailability(discipline as Discipline,current);
  const {date,month,slots,selected}=pickDate(dates,query);
  const keep={date,month:month.slice(0,7)};
  const href=(extra:Record<string,string>)=>go({...extra,swap:undefined,first:undefined});
  const issue=query.get('issue');
  const notices=<>
    {issue==='1' && <Notice tone="warning" title={l('Ce créneau n’est plus disponible','This time is no longer available')} focus>
      {l('Aucun cours n’a été retenu. Les autres dates sont conservées.','No lesson was held. Your other dates are kept.')}</Notice>}
    {issue==='validity' && <Notice tone="error" title={l('Hors validité du forfait','Outside the package validity')} focus/>}
  </>;

  if(format==='single'){
    const total=fixture.singleXof;
    return <JourneyLayout eyebrow={name+' · '+l('cours individuel','single lesson')} title={l('Votre cours','Your lesson')} image={image}
      lead={<p>{l('45 minutes · professeur fictif · ','45 minutes · sample teacher · ')}{business.location}</p>}>
      {notices}
      <SlotPicker locale={locale} dates={dates} date={date} month={month} slots={slots} selected={selected} href={href}/>
      <form className={s.stack} action={'/'+locale+'/reservation-action'} method="post">
        <input type="hidden" name="service" value="lesson"/><input type="hidden" name="format" value="single"/>
        <input type="hidden" name="discipline" value={discipline!}/><input type="hidden" name="date" value={date}/>
        <input type="hidden" name="windowId" value={selected?.windowId??''}/><input type="hidden" name="startsAt" value={selected?.startsAt??''}/>
        <input type="hidden" name="current" value={current??''}/><input type="hidden" name="requestKey" value={randomUUID()}/>
        <ChoiceSubmit value="reserve" disabled={!selected} icon="calendar"
          eyebrow={selected?when(locale,selected.startsAt):undefined} title={selected?l('Continuer','Continue'):l('Choisissez un horaire','Choose a time')}/>
      </form>
      <BookingSummary locale={locale} rows={[{icon:discipline==='piano'?'piano':'mic',label:name,value:'45 min'}]}
        depositLabel={l('Acompte (30 %)','Deposit (30%)')}
        amounts={{total:money(locale,total),deposit:money(locale,deposit(total)),balance:money(locale,total-deposit(total))}}/>
      <Link href={go({format:undefined})} icon="arrow-left">{l('Modifier mon choix','Change my choice')}</Link>
    </JourneyLayout>;
  }

  // Package: first chosen start, then a weekly plan (recurring) or the first lesson only (flexible).
  const firstParam=query.get('first');
  const first=firstParam&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(firstParam)?firstParam+':00.000Z':selected?.startsAt;
  const swaps=parseSwaps(query.get('swap'));
  const plan=first?mode==='recurring'?await planSeries(discipline as Discipline,first,pack.sessions,swaps,current):
    [{original:first,startsAt:first,available:Boolean(dates.get(first.slice(0,10))?.find(x=>x.startsAt===first)?.available),
      windowId:null,replaced:false,deferred:false,suggestions:[] as string[]}]:[];
  const scheduled=plan.filter(item=>item.available).map(item=>item.startsAt!);
  const conflicts=plan.filter(item=>!item.available && !item.deferred);
  const total=pack.priceXof;
  const withSwap=(original:string,to:string)=>go({first:first!.slice(0,16),swap:encodeSwaps({
    ...Object.fromEntries(Object.entries(swaps).map(([k,v])=>[k,v])),[original.slice(0,10)]:to})});
  const conflict=conflicts[0];
  return <JourneyLayout eyebrow={name+' · '+pack.sessions+l(' cours',' lessons')}
    title={conflict?l('Remplacer le ','Replace ')+dayLabel(locale,conflict.original,'short'):
      mode==='recurring'?l('Vos cours de la semaine','Your weekly lessons'):l('Votre premier cours','Your first lesson')}
    image={image}
    lead={<p>{conflict?l('Gardez les autres dates. Choisissez un remplacement ou gardez ce cours en crédit.',
      'Keep your other dates. Choose a replacement or keep this lesson as a credit.'):
      l('45 min par cours · valable '+pack.validityDays+' jours après paiement','45 min per lesson · valid '+pack.validityDays+' days after payment')}</p>}
    aside={mode==='flexible'&&<CreditMeter locale={locale} remaining={Math.min(4,Math.max(0,pack.sessions-scheduled.length)) as 0|1|2|3|4}
      title={l('Forfait ','Package · ')+name.toLowerCase()+' · '+pack.sessions+l(' cours',' lessons')}
      validity={l('Cours restants à planifier après paiement','Lessons left to schedule after payment')}/>}>
    {notices}
    {!firstParam && <SlotPicker locale={locale} dates={dates} date={date} month={month} slots={slots} selected={selected}
      href={extra=>go({...keep,...extra})}/>}
    {first && <Panel title={mode==='recurring'?l('Planning hebdomadaire','Weekly plan'):l('Premier cours','First lesson')}>
      <ul className={s.lines}>
        {plan.map(item=><li key={item.original} data-state={!item.available&&!item.deferred?'unavailable':undefined}>
          <span>{item.deferred?dayLabel(locale,item.original,'short')+l(' · gardé en crédit',' · kept as a credit'):
            when(locale,item.startsAt??item.original)}{item.replaced?l(' (remplacement)',' (replacement)'):''}</span>
          <strong>{item.available?l('Libre','Free'):item.deferred?l('Crédit','Credit'):l('Indisponible','Unavailable')}</strong>
        </li>)}
      </ul>
      {firstParam && <Link href={go({...keep})} icon="arrow-left">{l('Changer le premier cours','Change the first lesson')}</Link>}
    </Panel>}
    {conflict && <>
      {conflict.suggestions.map(option=><ChoiceLink key={option} href={withSwap(conflict.original,option)} icon="calendar"
        eyebrow={l('Remplacement','Replacement')} title={when(locale,option)} detail={l('Vérifier le créneau','Check this time')}/>)}
      <ChoiceLink href={withSwap(conflict.original,'')} icon="ticket" eyebrow={l('Plus tard','Later')}
        title={l('Garder ce cours en crédit','Keep this lesson as a credit')} detail={l('À réserver avant la fin de validité','Book it before the package expires')}/>
    </>}
    {first && !firstParam && selected && <ChoiceLink href={go({first:selected.startsAt.slice(0,16)})} icon="arrow-right"
      eyebrow={when(locale,selected.startsAt)} title={mode==='recurring'?l('Voir les '+pack.sessions+' dates','See the '+pack.sessions+' dates'):l('Continuer','Continue')}/>}
    {firstParam && <form className={s.stack} action={'/'+locale+'/reservation-action'} method="post">
      <input type="hidden" name="service" value="lesson"/><input type="hidden" name="format" value="package"/>
      <input type="hidden" name="discipline" value={discipline!}/><input type="hidden" name="mode" value={mode!}/>
      <input type="hidden" name="first" value={firstParam}/><input type="hidden" name="swap" value={query.get('swap')??''}/>
      <input type="hidden" name="starts" value={scheduled.join(',')}/>
      <input type="hidden" name="current" value={current??''}/><input type="hidden" name="requestKey" value={randomUUID()}/>
      <ChoiceSubmit value="reserve" disabled={Boolean(conflict)||!scheduled.length} icon="calendar-check"
        eyebrow={scheduled.length+' / '+pack.sessions+l(' cours planifiés',' lessons scheduled')}
        title={conflict?l('Résolvez le conflit','Resolve the conflict'):l('Valider et payer l’acompte','Confirm and pay the deposit')}
        detail={money(locale,total)+' · '+l('acompte ','deposit ')+money(locale,deposit(total))}/>
    </form>}
    <BookingSummary locale={locale} rows={[{icon:'ticket',label:l('Forfait','Package'),value:pack.sessions+' × 45 min'}]}
      depositLabel={l('Acompte (30 %)','Deposit (30%)')}
      amounts={{total:money(locale,total),deposit:money(locale,deposit(total)),balance:money(locale,total-deposit(total))}}/>
    <Link href={go({mode:undefined,first:undefined,swap:undefined})} icon="arrow-left">{l('Modifier mon choix','Change my choice')}</Link>
    <Link href={shellPath(locale,'music')} icon="arrow-left">{l('Piano et chant','Piano and singing')}</Link>
  </JourneyLayout>;
}
