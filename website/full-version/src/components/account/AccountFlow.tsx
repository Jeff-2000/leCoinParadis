import {localizedNext} from '@/server/account/access';
import {randomUUID} from 'node:crypto';
import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {AccountTile,CreditMeter,NextVisit,Timeline} from '@/components/booking/Patterns';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {Shell} from '@/components/shell/Shell';
import {lessonFixtures,requestPolicy,type Discipline} from '@/content/expanded-fixtures';
import {venueShell} from '@/config/venue-shell';
import {accountPath,type AccountView} from '@/i18n/account-routes';
import type {Locale} from '@/i18n/locales';
import {bookingPath,isExpandedKind,type ServiceKind} from '@/i18n/restaurant-routes';
import {shellPath} from '@/i18n/shell-routes';
import {customerHold,customerRecords,outbox,type CustomerHold} from '@/server/account/customer';
import {creditOwner,currentOwner,holdOwner,type CurrentOwner} from '@/server/account/owner';
import {expandedDb} from '@/server/booking/expanded';
import {entitlementsFor,lessonAvailability} from '@/server/booking/lesson';
import {pickDate,SlotPicker} from '@/components/journeys/SlotPicker';
import {expandedSummary} from '@/components/journeys/summary';
import {fullDate,money,timeLabel,when} from '@/components/journeys/format';
import {ChoiceLink,ChoiceSubmit,Facts,JourneyLayout,Notice,Panel,SampleBadge} from '@/components/journeys/Journey';
import c from '@/components/controls/controls.module.css';
import s from '@/components/journeys/journeys.module.css';
import r from '@/components/restaurant/restaurant.module.css';

type L=(fr:string,en:string)=>string;
const names:Record<string,[string,string]>={restaurant:['Restaurant','Restaurant'],beauty:['Beauté','Beauty'],
  wellness:['Bien-être','Wellness'],stay:['Hébergement','Stay'],lesson:['Piano et chant','Piano and singing'],quote:['Devis','Quote']};
const outcomes:Record<string,[string,string]>={confirmed:['Confirmée','Confirmed'],pending:['Paiement en cours','Payment pending'],
  uncertain:['À vérifier','Being checked'],late:['Paiement tardif · vérification','Late payment · under review'],
  staff:['Vérification par l’équipe','Staff review'],expired:['Expirée','Expired'],decline:['Paiement refusé','Payment declined']};
const methods:Record<string,[string,string]>={card:['Carte (simulée)','Card (simulated)'],wave:['Wave (simulé)','Wave (simulated)'],orange_money:['Orange Money (simulé)','Orange Money (simulated)']};
const requestNames:Record<string,[string,string]>={change:['Modification','Change'],cancel:['Annulation','Cancellation'],
  refund_review:['Examen de remboursement','Refund review']};
const reasons:Record<string,[string,string]>={within_policy:['Demande enregistrée. L’équipe vous répond.','Request recorded. The team will reply.'],
  inside_cutoff:['Moins de '+requestPolicy.changeCutoffHours+' h avant le rendez-vous : appelez l’équipe.','Less than '+requestPolicy.changeCutoffHours+' h before: call the team.'],
  not_confirmed:['Seule une réservation confirmée peut être modifiée.','Only a confirmed booking can be changed.'],
  eligible_review:['Demande transmise. Aucun remboursement n’est automatique.','Request sent. No refund is automatic.'],
  no_refund_basis:['Aucun motif de remboursement pour l’instant. Annulez d’abord dans les délais.','No basis for a refund yet. Cancel within the policy first.']};

export function describe(locale:Locale,hold:CustomerHold) {
  const kind=hold.variant.service.kind as ServiceKind;
  const title=isExpandedKind(kind)?expandedSummary(locale,kind,hold,hold.variant.key).title:
    (names[kind]?.[locale==='fr'?0:1]??kind)+' · '+hold.variant.key.replace(/-/g,' ');
  const reference=hold.booking?.reference??hold.creditUse?.reference??'';
  return {kind,title,reference};
}

async function isLoopback() {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test((await headers()).get('host')??'');
}

export async function AccountFlow({locale,view,query}:{locale:Locale;view:AccountView;query:URLSearchParams}) {
  const owner=await currentOwner();
  if(!owner)notFound();
  const other=locale==='fr'?'en':'fr';
  const keep=new URLSearchParams([...query].filter(([key])=>['id','entitlement','date','month','time'].includes(key)));
  if(view==='signIn'&&query.has('next'))keep.set('next',localizedNext(query.get('next'),other,accountPath(other,'home')));
  if(view==='link'&&/^[a-f0-9]{64}$/.test(query.get('token')??''))keep.set('token',query.get('token')!);
  return <Shell locale={locale} route="bookings" languageHref={accountPath(other,view,keep)}>
    <main id="main-content" tabIndex={-1} className={r.main}>
      <div className={r.top+' '+s.top}><ActionLink href={accountPath(locale,'home')} kind="secondary"><Icon name="chevron-left" size={16}/>{locale==='fr'?'Mon espace':'My bookings'}</ActionLink>
        <SampleBadge detail={locale==='fr'?'Aperçu privé · aucun message réel':'Private preview · no real messages'}/></div>
      <View locale={locale} view={view} query={query} owner={owner}/>
    </main>
  </Shell>;
}

async function View({locale,view,query,owner}:{locale:Locale;view:AccountView;query:URLSearchParams;owner:CurrentOwner}) {
  const fr=locale==='fr';
  const l:L=(a,b)=>fr?a:b;
  const action='/'+locale+'/journey-action';
  const issue=query.get('issue');

  if(view==='signIn'){
    if(query.get('sent'))return <JourneyLayout eyebrow={l('Connexion','Sign in')} title={l('Vérifiez votre boîte','Check your inbox')}
      lead={<p>{l('Si l’adresse est valide, un lien à usage unique valable 15 minutes vient d’être envoyé.',
        'If the address is valid, a one-time link valid for 15 minutes has been sent.')}</p>}>
      <Notice tone="info" title={l('Aperçu privé','Private preview')}>{l('Les messages restent dans la boîte locale. Aucun e-mail réel n’est envoyé.',
        'Messages stay in the local outbox. No real email is sent.')}</Notice>
      <ChoiceLink href={accountPath(locale,'outbox')} icon="mail" eyebrow={l('Aperçu privé','Private preview')} title={l('Ouvrir la boîte locale','Open the local outbox')}/>
    </JourneyLayout>;
    return <JourneyLayout eyebrow={l('Mon espace','My bookings')} title={l('Se connecter','Sign in')}
      lead={<p>{l('Pas de mot de passe : recevez un lien de connexion par e-mail.','No password: get a sign-in link by email.')}</p>}>
      {issue==='email' && <Notice tone="error" focus title={l('Adresse non valide','Invalid address')}>{l('Utilisez une adresse fictive (example.com ou .test).','Use a fictional address (example.com or .test).')}</Notice>}
      <form className={s.form} action={action} method="post">
        <input type="hidden" name="intent" value="sign-in"/>
        <input type="hidden" name="next" value={query.get('next')??''}/>
        <label>{l('E-mail fictif','Fictional email')}<input type="email" name="email" required autoComplete="email" aria-invalid={issue==='email'||undefined}/></label>
        <button type="submit" className={'cp-label '+c.button+' '+c.primary}>{l('Recevoir le lien','Send me the link')}</button>
      </form>
      <ChoiceLink href={accountPath(locale,'guest')} icon="ticket" eyebrow={l('Sans compte','No account')} title={l('Retrouver une réservation','Find a booking')}/>
    </JourneyLayout>;
  }

  if(view==='guest'){
    if(query.get('sent'))return <JourneyLayout eyebrow={l('Sans compte','No account')} title={l('Lien envoyé si tout correspond','Link sent if everything matches')}
      lead={<p>{l('Si l’adresse et la référence correspondent, un lien valable 30 minutes vient d’être envoyé. La réponse est la même dans tous les cas.',
        'If the address and reference match, a link valid for 30 minutes has been sent. The answer is the same either way.')}</p>}>
      <ChoiceLink href={accountPath(locale,'outbox')} icon="mail" eyebrow={l('Aperçu privé','Private preview')} title={l('Ouvrir la boîte locale','Open the local outbox')}/>
    </JourneyLayout>;
    return <JourneyLayout eyebrow={l('Sans compte','No account')} title={l('Retrouver ma réservation','Find my booking')}
      lead={<p>{l('Une référence seule ne donne aucun accès. Nous envoyons un lien à l’adresse utilisée lors de la réservation.',
        'A reference alone grants no access. We send a link to the address used when booking.')}</p>}>
      {issue && <Notice tone="error" focus title={issue==='email'?l('Adresse non valide','Invalid address'):l('Référence non valide','Invalid reference')}/>}
      <form className={s.form} action={action} method="post">
        <input type="hidden" name="intent" value="guest-access"/>
        <label>{l('Référence','Reference')}<input name="reference" required pattern="[Cc][Pp]-[A-Za-z0-9\-]{4,60}" placeholder="CP-…" autoComplete="off"/></label>
        <label>{l('E-mail fictif utilisé','Fictional email used')}<input type="email" name="email" required autoComplete="email"/></label>
        <button type="submit" className={'cp-label '+c.button+' '+c.primary}>{l('Recevoir un lien d’accès','Send me an access link')}</button>
      </form>
    </JourneyLayout>;
  }

  if(view==='link'){
    const token=query.get('token')??'';
    if(issue)return <JourneyLayout eyebrow={l('Lien d’accès','Access link')}
      title={issue==='expired'?l('Ce lien a expiré','This link has expired'):issue==='used'?l('Lien déjà utilisé','Link already used'):l('Lien non valide','Invalid link')}
      lead={<p>{l('Pour votre sécurité, chaque lien fonctionne une seule fois et pour une durée limitée. Demandez-en un nouveau.',
        'For your security, each link works once and for a limited time. Ask for a new one.')}</p>}>
      <ChoiceLink href={accountPath(locale,'guest')} icon="refresh" title={l('Recevoir un nouveau lien','Get a new link')}/>
      <ChoiceLink href={accountPath(locale,'signIn')} icon="user" title={l('Se connecter','Sign in')}/>
    </JourneyLayout>;
    // A button rather than an automatic visit, so link scanners cannot use up the link.
    return <JourneyLayout eyebrow={l('Lien d’accès','Access link')} title={l('Ouvrir mon espace','Open my bookings')}
      lead={<p>{l('Confirmez pour ouvrir l’accès sur cet appareil.','Confirm to open access on this device.')}</p>}>
      <form className={s.stack} action={action} method="post">
        <input type="hidden" name="token" value={/^[a-f0-9]{64}$/.test(token)?token:''}/>
        <ChoiceSubmit value="consume-link" icon="key" eyebrow={l('Usage unique','Single use')} title={l('Continuer','Continue')}/>
      </form>
    </JourneyLayout>;
  }

  if(view==='outbox'||view==='desk'){
    if(!await isLoopback())notFound();
    return view==='outbox'?<Outbox locale={locale} l={l}/>:<Desk locale={locale} l={l} query={query}/>;
  }

  const records=owner.account||owner.grant?await customerRecords(holdOwner(owner)):null;

  if(view==='booking'){
    const hold=await customerHold(holdOwner(owner),query.get('id')??'').catch(()=>null);
    if(!hold)return <JourneyLayout eyebrow={l('Mon espace','My bookings')} title={l('Réservation introuvable','Booking not found')}
      lead={<p>{l('Connectez-vous ou demandez un lien d’accès. Une référence seule ne suffit pas.','Sign in or ask for an access link. A reference alone is not enough.')}</p>}>
      <ChoiceLink href={accountPath(locale,'guest')} icon="mail" title={l('Recevoir un lien d’accès','Get an access link')}/>
    </JourneyLayout>;
    return <Booking locale={locale} l={l} hold={hold as CustomerHold} query={query} action={action}/>;
  }

  if(view==='lessons')return <Lessons locale={locale} l={l} owner={owner} query={query} action={action}/>;

  // Home
  const linked=query.get('linked');
  const notices=<>
    {query.get('signedOut') && <Notice tone="success" title={l('Vous êtes déconnecté','You are signed out')}/>}
    {linked && <Notice tone={linked==='linked'||linked==='already'?'success':'error'} focus
      title={linked==='linked'?l('Réservation associée à votre compte','Booking linked to your account'):linked==='already'?l('Déjà associée','Already linked'):
        linked==='mismatch'?l('Adresse différente','Different address'):l('Associée à un autre compte','Linked to another account')}>
      {linked==='mismatch'?l('Connectez-vous avec l’adresse utilisée pour réserver.','Sign in with the address used to book.'):null}</Notice>}
  </>;
  if(!records)return <JourneyLayout eyebrow="Le Coin Paradis" title={l('Mon espace','My bookings')}
    lead={<p>{l('Retrouvez vos réservations, devis, paiements et cours.','Find your bookings, quotes, payments and lessons.')}</p>}>
    {notices}
    <ChoiceLink href={accountPath(locale,'signIn')} icon="user" eyebrow={l('Avec un compte','With an account')} title={l('Se connecter','Sign in')}
      detail={l('Lien par e-mail, sans mot de passe','Email link, no password')}/>
    <ChoiceLink href={accountPath(locale,'guest')} icon="ticket" eyebrow={l('Sans compte','No account')} title={l('Retrouver une réservation','Find a booking')}
      detail={l('Référence et e-mail','Reference and email')}/>
    <ChoiceLink href={accountPath(locale,'lessons')} icon="piano" eyebrow={l('Sur cet appareil','On this device')} title={l('Mes cours','My lessons')}/>
  </JourneyLayout>;

  const now=new Date();
  const upcoming=records.holds.filter(hold=>hold.startsAt>now);
  const past=records.holds.filter(hold=>hold.startsAt<=now);
  const next=upcoming.find(hold=>hold.outcome==='confirmed');
  const attempts=records.holds.flatMap(hold=>hold.attempts.map(attempt=>({attempt,hold})));
  const credits=records.entitlements.filter(item=>!item.expired).reduce((sum,item)=>sum+item.remaining,0);
  return <JourneyLayout eyebrow={owner.account?l('Compte','Account'):l('Accès invité','Guest access')}
    title={owner.account?l('Mon espace','My bookings'):l('Votre réservation','Your booking')}
    lead={<p>{owner.account?l('Connecté jusqu’à la fin de la session de prévisualisation.','Signed in for this preview session.'):
      l('Accès limité à ce dossier pendant 30 minutes.','Access limited to this record for 30 minutes.')}</p>}
    aside={next?<NextVisit locale={locale} title={l('Prochaine visite','Next visit')} service={describe(locale,next).title}
      when={when(locale,next.startsAt)} status="confirmed" statusLabel={outcomes.confirmed![fr?0:1]}
      amounts={{total:money(locale,next.totalXof),deposit:money(locale,next.depositXof),balance:money(locale,next.balanceXof)}}
      reference={describe(locale,next).reference} manageHref={accountPath(locale,'booking',{id:next.id})} directionsHref={venueShell.directionsHref}/>:undefined}>
    {notices}
    {owner.account && owner.grant && <form className={s.stack} action={action} method="post">
      <ChoiceSubmit value="link-account" icon="link" eyebrow={l('Une seule fois','One time only')} title={l('Associer ce dossier à mon compte','Link this record to my account')}
        detail={l('Même adresse e-mail requise','Same email address required')}/>
    </form>}
    {!owner.account && <ChoiceLink href={accountPath(locale,'signIn',{next:accountPath(locale,'home')})} icon="user"
      eyebrow={l('Garder l’historique','Keep the history')} title={l('Associer à un compte','Link to an account')} detail={l('Se connecter avec la même adresse','Sign in with the same address')}/>}
    {owner.account && !owner.grant && <ChoiceLink href={accountPath(locale,'guest')} icon="link" eyebrow={l('Réservé sans compte ?','Booked without an account?')}
      title={l('Ajouter une réservation','Add a booking')} detail={l('Référence et même adresse e-mail, une seule fois','Reference and the same email, once')}/>}
    <div className={s.tiles}>
      <AccountTile title={l('Réservations','Bookings')} metric={String(upcoming.length)} detail={l('à venir','upcoming')} href="#reservations"/>
      <AccountTile title={l('Devis','Quotes')} metric={String(records.quotes.length)} detail={l('suivis','tracked')} href="#devis"/>
      <AccountTile title={l('Paiements','Payments')} metric={String(attempts.length)} detail={l('tentatives simulées','simulated attempts')} href="#paiements"/>
      <AccountTile title={l('Crédits de cours','Lesson credits')} metric={String(credits)} detail={l('restants','remaining')} href={accountPath(locale,'lessons')}/>
    </div>
    <Panel id="reservations" title={l('Réservations à venir','Upcoming bookings')}>
      {upcoming.length?<ul className={s.lines}>{upcoming.map(hold=>{const d=describe(locale,hold);return <li key={hold.id}>
        <a href={accountPath(locale,'booking',{id:hold.id})}>{d.title}</a>
        <span>{when(locale,hold.startsAt)} · {outcomes[hold.outcome??'expired']?.[fr?0:1]}</span></li>;})}</ul>:
        <p className="cp-small">{l('Aucune réservation à venir.','No upcoming bookings.')}</p>}
    </Panel>
    <Panel id="devis" title={l('Mes devis','My quotes')}>
      {records.quotes.length?<ul className={s.lines}>{records.quotes.map(quote=><li key={quote.id}>
        <a href={bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:quote.id}))}>{quote.reference}</a>
        <span>{({requested:l('Demandé','Requested'),sent:l('Reçu','Received'),accepted:l('Accepté','Accepted'),declined:l('Refusé','Declined'),
          expired:l('Expiré','Expired')} as Record<string,string>)[quote.status]}{quote.revisions[0]?' · '+money(locale,quote.revisions[0].totalXof):''}</span></li>)}</ul>:
        <p className="cp-small">{l('Aucun devis.','No quotes.')}</p>}
    </Panel>
    <Panel id="paiements" title={l('Paiements','Payments')}>
      {attempts.length?<div className={s.scroll}><table className={'cp-small '+s.table}><thead><tr>
        <th scope="col">{l('Date','Date')}</th><th scope="col">{l('Moyen','Method')}</th><th scope="col">{l('Montant','Amount')}</th><th scope="col">{l('État','State')}</th></tr></thead>
        <tbody>{attempts.map(({attempt,hold})=><tr key={attempt.id}><td>{fullDate(locale,attempt.createdAt)}</td><td>{methods[attempt.method]?.[locale==='fr'?0:1]??attempt.method}</td>
          <td>{money(locale,attempt.expectedXof)}</td><td>{attempt.state==='settled'&&hold.booking?l('Acompte vérifié','Deposit verified'):
            ({pending:l('En attente','Pending'),failed:l('Refusé','Declined'),settled:l('Reçu · vérification','Received · review'),
              expired:l('Expiré','Expired')} as Record<string,string>)[attempt.state]??attempt.state}</td></tr>)}</tbody></table></div>:
        <p className="cp-small">{l('Aucun paiement.','No payments.')}</p>}
      {upcoming.some(hold=>hold.booking&&hold.balanceXof>0) && <p className="cp-small">{l('Solde à régler sur place : ','Balance due on site: ')}
        {money(locale,upcoming.filter(hold=>hold.booking).reduce((sum,hold)=>sum+hold.balanceXof,0))}</p>}
    </Panel>
    <Panel id="historique" title={l('Historique','History')}>
      {past.length?<ul className={s.lines}>{past.map(hold=><li key={hold.id}><a href={accountPath(locale,'booking',{id:hold.id})}>{describe(locale,hold).title}</a>
        <span>{fullDate(locale,hold.startsAt)}</span></li>)}</ul>:<p className="cp-small">{l('Aucune visite passée.','No past visits.')}</p>}
    </Panel>
    {owner.account && <form action={action} method="post"><button type="submit" name="intent" value="sign-out"
      className={'cp-label '+c.button+' '+c.outline}>{l('Se déconnecter','Sign out')}</button></form>}
  </JourneyLayout>;
}

function Booking({locale,l,hold,query,action}:{locale:Locale;l:L;hold:CustomerHold;query:URLSearchParams;action:string}) {
  const fr=locale==='fr';
  const d=describe(locale,hold);
  const result=query.get('result'),reason=query.get('reason'),kind=query.get('request');
  const summary=isExpandedKind(d.kind)?expandedSummary(locale,d.kind,hold,hold.variant.key):null;
  const status=hold.outcome??'expired';
  return <JourneyLayout eyebrow={names[d.kind]?.[fr?0:1]??''} title={d.title}
    lead={<p>{when(locale,hold.startsAt)} · {outcomes[status]?.[fr?0:1]}</p>}
    aside={<Timeline locale={locale} steps={[
      {state:'done',title:l('Réservation','Booking'),detail:fullDate(locale,hold.requestedAt)},
      {state:hold.booking||hold.creditUse?'done':status==='expired'?'issue':'current',title:l('Acompte','Deposit'),
        detail:hold.creditUse?l('Crédit de forfait','Package credit'):money(locale,hold.depositXof)},
      {state:'upcoming',title:l('Visite','Visit'),detail:when(locale,hold.startsAt)},
    ]}/>}>
    {result && kind && <Notice tone={result==='received'?'success':'warning'} focus
      title={(requestNames[kind]?.[fr?0:1]??'')+' · '+(result==='received'?l('demande reçue','request received'):l('non disponible','not available'))}>
      {reasons[reason??'']?.[fr?0:1]}</Notice>}
    <Panel title={l('Détails','Details')}>
      <Facts rows={[
        {icon:'ticket',label:l('Référence','Reference'),value:<span className={s.mono}>{d.reference||'—'}</span>},
        ...(summary?summary.rows.map(row=>({icon:row.icon,label:row.label,value:row.value})):[]),
        {icon:'receipt',label:l('Total','Total'),value:money(locale,hold.totalXof)},
        {icon:'wallet',label:l('Acompte payé','Deposit paid'),value:hold.booking?money(locale,hold.depositXof):'—'},
        {icon:'wallet',label:l('Solde sur place','Balance on site'),value:money(locale,hold.balanceXof)},
      ]}/>
    </Panel>
    <form className={s.stack} action={action} method="post">
      <input type="hidden" name="holdId" value={hold.id}/>
      <ChoiceSubmit name="kind" value="change" icon="calendar" eyebrow={l('Plus de '+requestPolicy.changeCutoffHours+' h avant','More than '+requestPolicy.changeCutoffHours+' h before')}
        title={l('Demander une modification','Request a change')}/>
      <ChoiceSubmit name="kind" value="cancel" icon="calendar-x" eyebrow={l('Selon les conditions','Under the terms')} title={l('Demander une annulation','Request a cancellation')}/>
      <ChoiceSubmit name="kind" value="refund_review" icon="shield-check" eyebrow={l('Examen par l’équipe','Staff review')} title={l('Demander un examen de remboursement','Request a refund review')}
        detail={l('Aucun remboursement automatique','No automatic refund')}/>
      <input type="hidden" name="intent" value="request"/>
    </form>
    {hold.requests.length>0 && <Panel title={l('Demandes enregistrées','Recorded requests')}>
      <ul className={s.lines}>{hold.requests.map(item=><li key={item.id}><span>{requestNames[item.kind]?.[fr?0:1]}</span><span>{fullDate(locale,item.createdAt)} · {l('reçue','received')}</span></li>)}</ul>
    </Panel>}
    <Link href={shellPath(locale,'terms')+'?'+new URLSearchParams({from:accountPath(locale,'booking',{id:hold.id})})} icon="document">{l('Conditions de réservation','Booking terms')}</Link>
    <Link href={accountPath(locale,'home')} icon="arrow-left">{l('Mon espace','My bookings')}</Link>
  </JourneyLayout>;
}

async function Lessons({locale,l,owner,query,action}:{locale:Locale;l:L;owner:CurrentOwner;query:URLSearchParams;action:string}) {
  const list=await entitlementsFor(creditOwner(owner));
  const chosen=list.find(item=>item.id===query.get('entitlement'))??list.find(item=>!item.expired&&item.remaining>0)??list[0];
  const booked=query.get('booked'),issue=query.get('issue');
  const notices=<>
    {booked && <Notice tone="success" focus title={l('Cours réservé avec un crédit','Lesson booked with a credit')}>{l('Référence ','Reference ')}{booked}</Notice>}
    {issue && <Notice tone="error" focus title={issue==='no_credit'?l('Plus de crédit','No credits left'):issue==='credit_expired'?l('Forfait expiré','Package expired'):
      issue==='unavailable'?l('Créneau pris entre-temps','Time taken in the meantime'):l('Réservation impossible','Booking not possible')}>
      {issue==='unavailable'?l('Aucun crédit n’a été utilisé.','No credit was used.'):null}</Notice>}
  </>;
  if(!list.length)return <JourneyLayout eyebrow={l('Piano et chant','Piano and singing')} title={l('Mes cours','My lessons')}
    lead={<p>{l('Les crédits apparaissent après la vérification de l’acompte d’un forfait.','Credits appear once a package deposit is verified.')}</p>}>
    {notices}
    <ChoiceLink href={bookingPath(locale,'lesson','lesson')} icon="piano" title={l('Choisir un forfait','Choose a package')}/>
    {!owner.account && <ChoiceLink href={accountPath(locale,'signIn',{next:accountPath(locale,'lessons')})} icon="user" title={l('Se connecter','Sign in')}/>}
  </JourneyLayout>;
  const discipline=(chosen?.discipline??'piano') as Discipline;
  const {dates}=chosen?await lessonAvailability(discipline):{dates:new Map()};
  const {date,month,slots,selected}=pickDate(dates,query);
  const href=(extra:Record<string,string>)=>accountPath(locale,'lessons',{...(chosen?{entitlement:chosen.id}:{}),date,month:month.slice(0,7),...extra});
  const usable=chosen&&!chosen.expired&&chosen.remaining>0;
  return <JourneyLayout eyebrow={l('Piano et chant','Piano and singing')} title={l('Mes cours','My lessons')}
    lead={<p>{l('Un crédit est utilisé une seule fois, même si vous validez deux fois.','A credit is used once, even if you submit twice.')}</p>}
    aside={chosen?<CreditMeter locale={locale} remaining={Math.min(4,Math.max(0,chosen.remaining)) as 0|1|2|3|4}
      title={lessonFixtures[discipline][locale]+' · '+chosen.credits+l(' cours',' lessons')}
      validity={(chosen.expired?l('Expiré le ','Expired on '):l('Valable jusqu’au ','Valid until '))+fullDate(locale,chosen.validUntil)}/>:undefined}>
    {notices}
    {list.length>1 && <div className={s.segmented}>{list.map(item=><a key={item.id} href={accountPath(locale,'lessons',{entitlement:item.id})}
      aria-current={item.id===chosen?.id?'true':undefined}>{lessonFixtures[item.discipline as Discipline]?.[locale]} · {item.remaining}/{item.credits}</a>)}</div>}
    {chosen && <Panel title={l('Cours planifiés','Scheduled lessons')}>
      <ul className={s.lines}>{chosen.uses.map((use,i)=>{const start=use.hold?.startsAt??use.claim?.startsAt;return <li key={use.id}>
        <span>{l('Cours ','Lesson ')}{i+1}</span><span>{start?when(locale,start):'—'}</span></li>;})}</ul>
    </Panel>}
    {usable && <>
      <SlotPicker locale={locale} dates={dates} date={date} month={month} slots={slots} selected={selected} href={href}/>
      <form className={s.stack} action={action} method="post">
        <input type="hidden" name="intent" value="credit-book"/><input type="hidden" name="entitlementId" value={chosen.id}/>
        <input type="hidden" name="windowId" value={selected?.windowId??''}/><input type="hidden" name="startsAt" value={selected?.startsAt??''}/>
        <input type="hidden" name="requestKey" value={randomUUID()}/>
        <ChoiceSubmit value="credit-book" name="confirm" disabled={!selected} icon="ticket" eyebrow={selected?when(locale,selected.startsAt):undefined}
          title={selected?l('Utiliser 1 crédit','Use 1 credit'):l('Choisissez un horaire','Choose a time')} detail={l('Aucun paiement','No payment')}/>
      </form>
    </>}
    {chosen?.expired && <Notice tone="warning" title={l('Forfait expiré','Package expired')}>{l('Les cours restants ne sont plus réservables. Contactez l’équipe.',
      'Remaining lessons can no longer be booked. Contact the team.')}</Notice>}
    {chosen && !chosen.expired && chosen.remaining===0 && <Notice tone="info" title={l('Tous les crédits sont utilisés','All credits are used')}/>}
  </JourneyLayout>;
}

async function Outbox({locale,l}:{locale:Locale;l:L}) {
  const items=await outbox();
  return <JourneyLayout eyebrow={l('Aperçu privé','Private preview')} title={l('Boîte d’envoi locale','Local outbox')}
    lead={<p>{l('Aucun message ne quitte cet ordinateur. Les adresses sont masquées.','No message leaves this computer. Addresses are masked.')}</p>}>
    {items.length?items.map(item=><Panel key={item.id} title={item.subject}>
      <p className="cp-small">{item.recipient} · {fullDate(locale,item.createdAt)} · {timeLabel(locale,item.createdAt)}</p>
      <p className="cp-body">{item.body}</p>
      {item.link && <Link href={item.link} icon="arrow-right">{l('Ouvrir le lien','Open the link')}</Link>}
    </Panel>):<p className="cp-body">{l('Aucun message.','No messages.')}</p>}
  </JourneyLayout>;
}

async function Desk({locale,l,query}:{locale:Locale;l:L;query:URLSearchParams}) {
  const quotes=await expandedDb().quote.findMany({orderBy:{createdAt:'desc'},take:20,include:{revisions:{orderBy:{number:'desc'},take:1}}});
  const tomorrow=new Date(+new Date()+86_400_000).toISOString().slice(0,10);
  const issue=query.get('issue');
  return <JourneyLayout eyebrow={l('Aperçu privé · équipe','Private preview · team')} title={l('Bureau des devis','Quote desk')}
    lead={<p>{l('Simulation de l’équipe : émettre ou réviser un devis. Rien n’est retenu avant acceptation.',
      'Team simulation: issue or revise a quote. Nothing is held before acceptance.')}</p>}>
    {query.get('issued') && <Notice tone="success" title={l('Devis envoyé dans la boîte locale','Quote sent to the local outbox')}/>}
    {issue && <Notice tone="error" focus title={l('Émission impossible','Could not issue')}>{issue}</Notice>}
    {quotes.map(quote=>{const request=quote.request as {summary?:string;alternative?:string};return <Panel key={quote.id} title={quote.reference+' · '+quote.status}>
      <p className="cp-small">{quote.service} · {request.summary}{request.alternative?' · '+l('révision demandée','revision requested'):''}
        {quote.revisions[0]?' · v'+quote.revisions[0].number+' '+money(locale,quote.revisions[0].totalXof):''}</p>
      <form className={s.form} action={'/'+locale+'/journey-action'} method="post">
        <input type="hidden" name="intent" value="harness-revise"/><input type="hidden" name="quoteId" value={quote.id}/>
        <label>{l('Libellé','Line')}<input name="line" defaultValue={l('Prestation sur mesure','Tailored service')} maxLength={120}/></label>
        <label>{l('Total (FCFA)','Total (FCFA)')}<input name="total" type="number" min={1} step={1} defaultValue={quote.revisions[0]?.totalXof??75000} required/></label>
        <label>{l('Réserve','Holds')}<select name="items" defaultValue={quote.service==='stay'?'room':'salon'}>
          <option value="salon">{l('Salon','Salon')}</option><option value="room">{l('Chambre','Room')}</option></select></label>
        <label>{l('Date','Date')}<input name="date" type="date" defaultValue={tomorrow} required/></label>
        <label>{l('Heure (salon)','Time (salon)')}<input name="time" defaultValue="10:00" pattern="\d{2}:\d{2}"/></label>
        <label>{l('Minutes (salon)','Minutes (salon)')}<input name="minutes" type="number" defaultValue={90}/></label>
        <label>{l('Chambre','Room')}<select name="room"><option value="room-jardin">Chambre Jardin</option><option value="room-suite">Suite Paradis</option></select></label>
        <label>{l('Nuits','Nights')}<input name="nights" type="number" min={1} max={7} defaultValue={2}/></label>
        <label>{l('Validité (minutes, facultatif)','Validity (minutes, optional)')}<input name="validMinutes" type="number" min={1}/></label>
        <button type="submit" className={'cp-label '+c.button+' '+c.primary}>{quote.currentRevision?l('Envoyer une révision','Send a revision'):l('Envoyer le devis','Send the quote')}</button>
      </form>
    </Panel>;})}
  </JourneyLayout>;
}
