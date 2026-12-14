import {randomUUID} from 'node:crypto';
import {Timeline} from '@/components/booking/Patterns';
import {Link} from '@/components/controls/actions';
import type {Locale} from '@/i18n/locales';
import {accountPath} from '@/i18n/account-routes';
import {bookingPath} from '@/i18n/restaurant-routes';
import {shellPath} from '@/i18n/shell-routes';
import {readQuote,type QuoteItem,type QuoteLine} from '@/server/booking/quote';
import {currentOwner,quoteOwner} from '@/server/account/owner';
import {fixtureDeposit} from '@/server/payments/fake';
import {outcome} from '@/server/booking/visit';
import {fullDate,money,timeLabel,when} from './format';
import {ChoiceLink,ChoiceSubmit,Facts,JourneyLayout,Notice,Panel} from './Journey';
import s from './journeys.module.css';

const issues={
  superseded:['Cette version a été remplacée','This version has been replaced','Seule la dernière version peut être acceptée.','Only the latest version can be accepted.'],
  expired:['Devis expiré','Quote expired','Aucun créneau n’a été retenu. Demandez une nouvelle proposition.','Nothing was held. Ask for a new proposal.'],
  unavailable:['Disponibilité perdue','No longer available','Un élément du devis n’est plus libre. Aucun acompte n’a été demandé.','Part of the quote is no longer free. No deposit was requested.'],
  closed:['Devis clos','Quote closed','Ce devis ne peut plus être modifié.','This quote can no longer be changed.'],
  unresolved:['Paiement en vérification','Payment under review','Un paiement précédent doit être vérifié. Ne payez pas à nouveau.','An earlier payment needs review. Don’t pay again.'],
} as const;

export async function QuoteView({locale,query}:{locale:Locale;query:URLSearchParams}) {
  const fr=locale==='fr';
  const l=(a:string,c:string)=>fr?a:c;
  const owner=await currentOwner();
  const id=query.get('quote')??'';
  const record=owner?await readQuote(quoteOwner(owner),id).catch(()=>null):null;
  if(!record)return <JourneyLayout eyebrow="Le Coin Paradis" title={l('Devis introuvable','Quote not found')}
    lead={<p>{l('Une référence seule ne donne aucun accès. Utilisez le lien reçu par e-mail ou votre compte.',
      'A reference alone grants no access. Use the emailed link or your account.')}</p>}>
    <ChoiceLink href={accountPath(locale,'guest')} icon="mail" title={l('Recevoir un lien d’accès','Get an access link')}/>
    <ChoiceLink href={accountPath(locale,'signIn')} icon="user" title={l('Se connecter','Sign in')}/>
  </JourneyLayout>;
  const {quote,current,expired}=record;
  const request=quote.request as {summary?:string;preferredDate?:string|null;alternative?:string};
  const lines=(current?.lines??[]) as QuoteLine[];
  const items=(current?.items??[]) as QuoteItem[];
  const holds=current?.holds??[];
  const active=holds.find(hold=>hold.state==='confirmed'||(['held','retryable'].includes(hold.state)&&hold.expiresAt>new Date()));
  const allHolds=quote.revisions.flatMap(revision=>revision.holds);
  const paidHold=allHolds.find(hold=>hold.booking);
  const underReview=allHolds.find(hold=>hold.attempts.length>0&&['late','staff','uncertain','pending'].includes(
    outcome({hold,booking:hold.booking,attempts:hold.attempts})??''));
  const checkout=(stage:'checkout'|'status',holdId:string)=>bookingPath(locale,stage,'quote',
    new URLSearchParams({quote:quote.id,hold:holdId}));
  const status=paidHold?'paid':active?'accepted':expired?'expired':quote.status;
  const issue=query.get('issue') as keyof typeof issues|null;
  const action='/'+locale+'/journey-action';
  const hidden=<><input type="hidden" name="quoteId" value={quote.id}/><input type="hidden" name="back" value={bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:quote.id}))}/></>;
  const deposit=current?fixtureDeposit(current.totalXof,30):0;
  const title=status==='requested'?l('Demande reçue','Request received'):status==='paid'?l('Devis réglé','Quote paid'):
    status==='declined'?l('Devis refusé','Quote declined'):status==='expired'?l('Devis expiré','Quote expired'):l('Votre devis','Your quote');
  const steps=[
    {state:'done' as const,title:l('Demande envoyée','Request sent'),detail:fullDate(locale,quote.createdAt)},
    {state:current?'done' as const:'current' as const,title:l('Devis reçu','Quote received'),
      detail:current?l('Version ','Version ')+String(current.number).padStart(2,'0'):l('En préparation','Being prepared')},
    {state:status==='accepted'||status==='paid'?'done' as const:status==='expired'||status==='declined'?'issue' as const:current?'current' as const:'upcoming' as const,
      title:l('Acceptation','Acceptance'),detail:current?l('Valable jusqu’au ','Valid until ')+fullDate(locale,current.validUntil)+' · '+timeLabel(locale,current.validUntil):'—'},
    {state:status==='paid'?'done' as const:status==='accepted'?'current' as const:'upcoming' as const,
      title:l('Acompte de 30 %','30% deposit'),detail:l('En ligne · solde sur place','Online · balance on site')},
  ];
  return <JourneyLayout eyebrow="Le Coin Paradis" title={title}
    lead={<p>{status==='paid'?l('L’acompte est vérifié. Retrouvez la réservation dans votre espace.','The deposit is verified. Find the booking in your account.'):
      status==='accepted'?l('Consultez le délai de réservation et le statut de l’acompte.','Check the hold deadline and deposit status.'):
      underReview?l('Un paiement précédent doit être vérifié.','An earlier payment needs review.'):
      l('Aucun créneau bloqué. La disponibilité sera vérifiée à l’acceptation.','Nothing is held. Availability is checked when you accept.')}</p>}
    aside={<Timeline locale={locale} steps={steps}/>}>
    {issue && issues[issue] && <Notice tone={issue==='unresolved'?'warning':'error'} title={issues[issue][fr?0:1]} focus>{issues[issue][fr?2:3]}</Notice>}
    {query.get('done')==='alternative' && <Notice tone="success" title={l('Demande de révision envoyée','Revision requested')}>
      {l('L’équipe prépare une nouvelle version. Rien n’est retenu.','The team is preparing a new version. Nothing is held.')}</Notice>}
    <Panel title={l('Récapitulatif','Summary')}>
      <Facts rows={[
        {icon:'document',label:l('Devis','Quote'),value:<span className={s.mono}>{quote.reference}{current?' · '+String(current.number).padStart(2,'0'):''}</span>},
        {icon:'sparkle',label:l('Demande','Request'),value:request.summary??'—'},
        ...(request.preferredDate?[{icon:'calendar' as const,label:l('Date souhaitée','Preferred date'),value:fullDate(locale,request.preferredDate)}]:[]),
        ...(current?[
          {icon:'calendar' as const,label:l('Réservé à l’acceptation','Held on acceptance'),value:<ul className={s.lines}>{items.map((item,i)=><li key={i}>
            <span>{item.label.replace(/ · \d{4}-.*$/,'')}</span><span>{when(locale,item.startsAt)}{item.units>1?' · ×'+item.units:''}</span></li>)}</ul>},
          {icon:'receipt' as const,label:l('Total','Total'),value:money(locale,current.totalXof)+l(' · acompte de 30 % ',' · 30% deposit ')+money(locale,deposit)},
          {icon:'clock' as const,label:l('Validité du devis','Quote validity'),value:fullDate(locale,current.validUntil)+' · '+timeLabel(locale,current.validUntil)+', Abidjan'},
        ]:[]),
      ]}/>
      {lines.length>0 && <ul className={s.lines}>{lines.map((line,i)=><li key={i}><span>{line.label}</span><strong>{money(locale,line.amountXof)}</strong></li>)}</ul>}
      {current?.note && <p className="cp-small">{current.note}</p>}
    </Panel>
    {underReview && status!=='accepted' && <ChoiceLink icon="wallet" href={checkout('status',underReview.id)}
      eyebrow={l('Paiement en vérification','Payment under review')} title={l('Vérifier le paiement précédent','Check the earlier payment')}
      detail={l('Conservez votre référence. Ne payez pas à nouveau.','Keep your reference. Do not pay again.')}/>}
    {status==='sent' && current && !underReview && <form className={s.stack} action={action} method="post">
      {hidden}<input type="hidden" name="revision" value={current.number}/><input type="hidden" name="requestKey" value={randomUUID()}/>
      <ChoiceSubmit value="quote-accept" icon="check-circle" eyebrow={l('Version ','Version ')+String(current.number).padStart(2,'0')}
        title={l('Accepter et payer l’acompte','Accept and pay the deposit')} detail={l('Vérifie la disponibilité, puis retient pendant 15 min','Checks availability, then holds for 15 min')}/>
      <ChoiceSubmit value="quote-decline" icon="calendar-x" eyebrow="Le Coin Paradis" title={l('Refuser ce devis','Decline this quote')}/>
    </form>}
    {status==='accepted' && active && <ChoiceLink icon="wallet" href={checkout(outcome({hold:active,booking:active.booking,attempts:active.attempts})?'status':'checkout',active.id)}
      eyebrow={l('Devis accepté','Quote accepted')} title={l('Reprendre le paiement','Resume payment')}
      detail={l('Même référence, aucun nouveau paiement','Same reference, no new payment')}/>}
    {status==='paid' && <ChoiceLink icon="ticket" href={accountPath(locale,'home')} eyebrow={paidHold?.booking?.reference??''} title={l('Voir dans mon espace','View in my account')}/>}
    {(status==='sent'||status==='expired'||issue==='unavailable') && <form className={s.stack} action={action} method="post">
      {hidden}<input type="hidden" name="note" value={issue==='unavailable'?'inventory':'option'}/>
      <ChoiceSubmit value="quote-alternative" icon="gift" eyebrow="Le Coin Paradis"
        title={issue==='unavailable'||status==='expired'?l('Demander une alternative','Ask for an alternative'):l('Ajouter une option','Add an option')}
        detail={l('Demander une révision','Request a revision')}/>
    </form>}
    {quote.revisions.length>1 && <Panel title={l('Versions précédentes','Earlier versions')}>
      <ul className={s.lines}>{quote.revisions.filter(rev=>rev.number!==quote.currentRevision).map(rev=><li key={rev.id}>
        <span>{l('Version ','Version ')+String(rev.number).padStart(2,'0')} · {l('remplacée','replaced')}</span><span>{money(locale,rev.totalXof)}</span></li>)}</ul>
    </Panel>}
    <ChoiceLink href={shellPath(locale,'terms')+'?'+new URLSearchParams({from:bookingPath(locale,'quoteView','quote',new URLSearchParams({quote:quote.id}))})}
      icon="document" eyebrow="Le Coin Paradis" title={l('Conditions de réservation','Booking terms')} detail={l('Acompte et modifications','Deposit and changes')}/>
    <Link href={accountPath(locale,'home')} icon="arrow-left">{l('Mon espace','My bookings')}</Link>
  </JourneyLayout>;
}
