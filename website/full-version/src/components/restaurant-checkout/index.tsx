import type { BookingHold } from '@prisma/client';
import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { ActionLink, Link } from '@/components/controls/actions';
import { BookingSteps, PaymentOption, StatusHero, Ticket, Timeline } from '@/components/booking/Patterns';
import { business } from '@/config/business';
import type { ServiceKind } from '@/i18n/restaurant-routes';
import type { Locale } from '@/i18n/locales';
import { shellPath } from '@/i18n/shell-routes';
import type { PaymentMethod } from '@/server/payments/provider';
import type { JourneySummary } from '@/components/journeys/summary';
import b from '@/components/booking/booking.module.css';
import c from '@/components/controls/controls.module.css';
import s from './checkout.module.css';

const outcomes = {
  pending: ['pending', 'Paiement en cours', 'Payment pending',
    'Ne payez pas à nouveau. Nous vérifions la transaction.', 'We’re checking your payment. Please don’t pay again.'],
  confirmed: ['success', 'Réservation confirmée', 'Booking confirmed',
    'Acompte vérifié · Disponibilité confirmée', 'Deposit verified · Availability confirmed'],
  decline: ['error', 'Paiement refusé', 'Payment declined',
    'Le refus est confirmé. Vous pouvez réessayer avant la fin du délai.', 'The decline has been verified. You can try again before the hold ends.'],
  expired: ['warning', 'Délai expiré', 'Hold expired',
    'Le créneau a été libéré. Choisissez une nouvelle date ou heure.', 'The table has been released. Choose another date or time.'],
  uncertain: ['pending', 'Paiement à vérifier', 'Payment unverified',
    'La réservation n’est pas confirmée. Conservez la référence et ne payez pas à nouveau.', 'Your booking is unconfirmed. Keep the reference and don’t pay again.'],
  late: ['warning', 'Paiement reçu hors délai', 'Late payment received',
    'Le créneau a été libéré. L’équipe doit vérifier le paiement. Ne payez pas à nouveau.', 'The table has been released. The team needs to review the payment. Don’t pay again.'],
  staff: ['pending', 'Vérification manuelle', 'Team review required',
    'Conservez votre référence. Ne payez pas à nouveau pendant la vérification.', 'Keep this reference. Don’t pay again while the payment is under review.'],
} as const;

type Outcome = keyof typeof outcomes;
export type CheckoutState = 'checkout'|'guest'|'member'|'edit'|'emailError'|'payment'|Outcome;

type CheckoutProps = {
  kind: ServiceKind;
  locale: Locale;
  state: CheckoutState;
  hold: BookingHold;
  action: string;
  contact: { name:string; email:string };
  reference?: string;
  method?: PaymentMethod;
  lastAttemptId?: string;
  providerExpired?: boolean;
  retryUnavailable?: boolean;
  bookingReference?: string;
  appointment?: {title:string;length:string;minutes:number;editHref:string;reselectHref:string};
  summary?: JourneySummary;
  quoteId?: string | null;
  scopedHold?: boolean;
};

type Intent = 'guest'|'member'|'edit'|'details'|'payment'|'pay'|'retry'|'refresh';

function Submit({ intent, children }: { intent:Intent; children:ReactNode }) {
  return <button type="submit" name="intent" value={intent} className={`cp-label ${c.button} ${c.primary}`}>
    {children}<Icon name="arrow-right" />
  </button>;
}

// Native form and anchor variants of the Choice card. Both work without hydration.
function Choice({ locale, icon, title, detail, ...target }: {
  locale:Locale; icon:IconName; title:string; detail:string;
} & ({intent:'member'|'edit'|'terms'|'privacy'} | {href:string; external?:boolean})) {
  const className = `${b.choice} ${s.choice}`;
  const body = <>
    <span className={b.disk}><Icon name={icon} /></span>
    <span className={b.details}>
      <span className="cp-eyebrow">{locale === 'fr' ? 'Réservation' : 'Booking'}</span>
      <span className="cp-heading-3">{title}</span>
      <span className="cp-small">{detail}</span>
    </span>
    <Icon name="arrow-right" />
  </>;
  return 'intent' in target ?
    <button type="submit" className={className} name="intent" value={target.intent}>{body}</button> :
    <a className={className} href={target.href} target={target.external ? '_blank' : undefined} rel="noopener">{body}</a>;
}

function ContactEditor({locale, contact, state}: Pick<CheckoutProps,'locale'|'contact'|'state'>) {
  const fr = locale === 'fr';
  const error = state === 'emailError';
  return <>
    {error && <div className={s.error} id="checkout-error" role="alert" tabIndex={-1} autoFocus>
      <strong className="cp-body-strong">{fr ? 'Vérifiez vos coordonnées' : 'Check your details'}</strong>
      <a className="cp-label" href="#email">{fr ? 'Utilisez une adresse fictive, par exemple alex@example.com.' : 'Use a fictional address, such as alex@example.com.'}</a>
    </div>}
    <div className={c.field}>
      <label className="cp-label" htmlFor="name">{fr ? 'Prénom fictif' : 'Sample first name'}</label>
      <input id="name" className="cp-body" name="name" defaultValue={contact.name || 'Alex'} required autoComplete="off" maxLength={80} />
    </div>
    <div className={c.field}>
      <label className="cp-label" htmlFor="email">{fr ? 'Adresse e-mail fictive' : 'Sample email address'}</label>
      <input id="email" type="email" className="cp-body" name="email" required autoComplete="off"
        aria-invalid={error} aria-describedby="email-hint" defaultValue={error ? '' : contact.email || 'alex@example.com'} />
      <div id="email-hint" className="cp-small">
        {fr ? 'Pour cet essai, utilisez une adresse fictive (example.com ou .test). Aucun e-mail ne sera envoyé.'
          : 'Use a fictional address for this preview (example.com or .test). No email will be sent.'}
      </div>
    </div>
    <Submit intent="details">{fr ? 'Enregistrer les coordonnées' : 'Save details'}</Submit>
  </>;
}

const methods = ['wave', 'orange_money', 'card'] as const;
function Payment({locale, method, lastAttemptId, deposit}: Pick<CheckoutProps,'locale'|'method'|'lastAttemptId'> & {deposit:string}) {
  const fr = locale === 'fr';
  return <>
    <input type="hidden" name="lastAttemptId" value={lastAttemptId ?? ''} />
    <Choice locale={locale} intent="terms" icon="document" title={fr ? 'Conditions de réservation' : 'Booking terms'}
      detail={fr ? 'Revenir à votre acompte après lecture' : 'Return to your deposit after reading'} />
    <fieldset className={b.stack}>
      <legend className={s.hidden}>{fr ? 'Mode de paiement' : 'Payment method'}</legend>
      {methods.map(key=><PaymentOption key={key} locale={locale} name="method" value={key}
        defaultChecked={key === (method ?? 'wave')} method={key === 'orange_money' ? 'orange' : key}
        hintText={key === 'card' ? (fr ? 'Crédit ou débit · simulation' : 'Credit or debit · simulation')
          : (fr ? 'Paiement mobile simulé' : 'Simulated mobile payment')} />)}
    </fieldset>
    <Submit intent="pay">{fr ? 'Payer l’acompte' : 'Pay deposit'} · {deposit}</Submit>
    <p className={`cp-small ${s.caption}`}><Icon name="lock" size={16}/> {fr ? 'Simulation uniquement. Aucun débit réel.' : 'Simulation only. No real charge.'}</p>
  </>;
}

function time(date:Date, locale:Locale) {
  return date.toLocaleTimeString(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    timeZone:business.timeZone, hour:'numeric', minute:'2-digit', hour12:locale === 'en',
  }).replace(':',locale === 'fr' ? ' h ' : ':').replace(/^0(?=\d)/,'').toLowerCase();
}

function Deadline({locale, hold, retry, appointment, summary}:Pick<CheckoutProps,'locale'|'hold'|'appointment'|'summary'> & {retry:boolean}) {
  return <p className={`cp-small ${s.deadline}`}>
    <Icon name="clock" size={16}/>
    {retry ? locale === 'fr' ? 'Réessai possible jusqu’à' : 'Retry window ends at'
      : summary ? summary.held[locale]+(locale === 'fr' ? ' jusqu’à' : ' until')
      : locale === 'fr' ? 'Créneau retenu jusqu’à' : appointment ? 'Appointment held until' : 'Table held until'} {time(hold.expiresAt,locale)} (Abidjan)
    {/* The clock can tick before hydration. Keep its single text node stable. */}
    <span role="timer" suppressHydrationWarning aria-label={locale === 'fr' ? 'Temps restant' : 'Time remaining'} data-deadline={hold.expiresAt.toISOString()}>{'\u00a0'}</span>
  </p>;
}

function StatusActions({locale, state, reselectHref}: {locale:Locale; state:Outcome; reselectHref?:string}) {
  const fr = locale === 'fr';
  if(state === 'confirmed') return <ActionLink href="#booking-summary">
    {fr ? 'Voir le récapitulatif' : 'View booking summary'}<Icon name="arrow-right" />
  </ActionLink>;
  if(state === 'expired') return <ActionLink href={reselectHref??shellPath(locale,'table')}>
    {fr ? 'Choisir un autre créneau' : 'Choose another time'}<Icon name="arrow-right" />
  </ActionLink>;
  if(state === 'decline') return <Submit intent="retry">{fr ? 'Réessayer le paiement' : 'Try payment again'}</Submit>;
  return <Submit intent="refresh">{fr ? 'Vérifier le statut' : 'Check status'}</Submit>;
}

function isOutcome(state:CheckoutState): state is Outcome {
  return Object.hasOwn(outcomes,state);
}

export function RestaurantCheckout(props:CheckoutProps) {
  const {locale, state, hold, action, contact, reference, method, summary} = props;
  // Expanded journeys reuse the appointment wording paths with their own server-built rows.
  const appointment = props.appointment ?? (summary ? {title:summary.title, length:'', minutes:0,
    editHref:summary.editHref, reselectHref:summary.reselectHref} : undefined);
  const fr = locale === 'fr';
  // An expired payment attempt can be retried only while its original hold is active.
  const paymentExpired = state === 'decline' && props.providerExpired;
  const retryUnavailable = state === 'decline' && props.retryUnavailable;
  const result = retryUnavailable ? [
    'warning', 'Ce créneau n’est plus disponible.', appointment?'This appointment is no longer available.':'This seating is no longer available.',
    'Choisissez un autre créneau pour poursuivre. Aucun nouvel acompte n’a été demandé.',
    appointment?'Choose another appointment to continue. No new deposit was requested.':'Choose another seating to continue. No new deposit was requested.',
  ] as const : paymentExpired ? [
    'warning', 'Tentative expirée', 'Payment attempt expired',
    'La tentative a expiré sans paiement. Réessayez avant la fin du délai.',
    'The payment attempt expired unpaid. Try again before the hold ends.',
  ] as const : appointment && state==='expired' ? [
    'warning','Délai expiré','Hold expired',
    'Le créneau a été libéré. Choisissez une nouvelle date ou heure.',
    'The appointment has been released. Choose another date or time.',
  ] as const : appointment && state==='late' ? [
    'warning','Paiement reçu hors délai','Late payment received',
    'Le créneau a été libéré. L’équipe doit vérifier le paiement. Ne payez pas à nouveau.',
    'The appointment has been released. The team needs to review the payment. Don’t pay again.',
  ] as const : isOutcome(state) ? outcomes[state] : null;
  const confirmed = state === 'confirmed';
  const booked = confirmed || Boolean(props.bookingReference);
  const tracking = reference || 'CP-DEMO-'+hold.id.slice(0,8).toUpperCase();
  const payment = state === 'payment';
  const editing = state === 'edit' || state === 'emailError';
  const exception = result && !confirmed && state !== 'pending';
  const showDeadline = !result || state === 'pending' || (state === 'decline' && !retryUnavailable);
  const percent = hold.depositPercent + (fr ? ' %' : '%');
  const amount = (n:number)=>n.toLocaleString(fr ? 'fr-FR' : 'en-GB') + ' FCFA';
  const amounts = {total:amount(hold.totalXof), deposit:amount(hold.depositXof), balance:amount(hold.balanceXof)};
  const date = hold.startsAt.toLocaleDateString(fr ? 'fr-FR' : 'en-GB',{
    day:'numeric', month:'short', year:'numeric', timeZone:business.timeZone,
  });
  const seating = date+' · '+time(hold.startsAt,locale);
  const rows = summary ? [...summary.rows] : [
    {icon:'calendar', label:fr ? 'Date et heure' : 'Date and time', value:seating},
    appointment?{icon:props.kind==='wellness'?'sparkle':'scissors',label:fr?'Durée':'Duration',
      value:appointment.minutes+' min'+(appointment.length?' · '+appointment.length:'')}:
    {icon:'users', label:fr ? 'Couverts' : 'Party size', value:String(hold.units)},
  ];
  const methodName = method === 'card' ? (fr ? 'Carte bancaire' : 'Credit/debit card')
    : method === 'orange_money' ? 'Orange Money' : 'Wave';
  if(method && result && (!booked || confirmed)) rows.push({icon:'wallet',label:fr ? 'Mode de paiement' : 'Payment method',value:methodName});
  const heading = payment ? (fr ? 'Votre acompte' : 'Your deposit')
    : state === 'checkout' ? (fr ? 'Vos coordonnées' : 'Your details')
    : editing ? (fr ? 'Modifier le contact' : 'Edit contact details')
    : state === 'member' ? (fr ? 'Mon compte simulé' : 'My simulated account')
    : (fr ? 'Votre contact' : 'Your contact');
  const editSelection = new URLSearchParams({date:hold.startsAt.toISOString().slice(0,10),
    time:hold.startsAt.toISOString().slice(11,16),party:String(hold.units)});
  const changeSelection = <Link href={appointment?.editHref??shellPath(locale,'table')+'?'+editSelection}>
    {fr ? 'Modifier la sélection' : 'Change selection'}
  </Link>;
  const ticketStatus = booked ? 'confirmed' : state === 'expired' || state === 'decline' ? 'closed' : 'pending';
  const ticketLabel = booked ? undefined : !result ? (summary ? summary.held[locale] : fr ? 'Créneau retenu' : appointment ? 'Appointment held' : 'Table held')
    : paymentExpired ? (fr ? 'Tentative expirée' : 'Attempt expired')
    : state === 'decline' ? (fr ? 'Refusé' : 'Declined')
    : state === 'expired' ? (fr ? 'Expiré' : 'Expired')
    : (fr ? 'En vérification' : 'Under review');
  const receipt = <div className={s.receipt} id={confirmed ? "booking-summary" : undefined} tabIndex={confirmed ? -1 : undefined}>
        <Ticket locale={locale} venue="Le Coin Paradis" service={appointment?.title??"Restaurant"}
          status={ticketStatus} statusLabel={ticketLabel} rows={rows} amounts={amounts}
          depositLabel={(fr ? 'Acompte' : 'Deposit')+' ('+percent+')'+(booked ? (fr ? ' · versé' : ' · paid') : '')}
          reference={props.bookingReference || tracking}/>
        {!result && !payment && changeSelection}
      </div>;
  return <div className={s.checkout} data-checkout-state={state}>
    {!exception && <BookingSteps locale={locale} current={confirmed ? 4 : payment || result ? 3 : 2}/>}
    <form className={s.layout} data-exception={exception || undefined} action={action} method="post" noValidate autoComplete="off">
      <input type="hidden" name="holdId" value={hold.id}/>
      {props.quoteId && <input type="hidden" name="quote" value={props.quoteId}/>}
      {props.scopedHold && <input type="hidden" name="scopedHold" value="1"/>}
      <input type="hidden" name="returnStage" value={payment?'payment':'checkout'}/>
      {editing && <input type="hidden" name="returnEdit" value="1"/>}
      {props.kind!=='restaurant' && <input type="hidden" name="service" value={props.kind}/>}
      <div className={s.intro}>
        <span className="cp-eyebrow">{fr ? 'Réservation' : 'Booking'}</span>
        {result && isOutcome(state) ? <>
          <StatusHero locale={locale} heading="h1" tone={result[0]} title={result[fr ? 1 : 2]}
            detail={result[fr ? 3 : 4]} reference={tracking}/>
          {retryUnavailable ? <ActionLink href={appointment?.reselectHref??shellPath(locale,'table')+'?'+new URLSearchParams({
            date:hold.startsAt.toISOString().slice(0,10), party:String(hold.units),
          })}>
            {fr ? 'Choisir un autre créneau' : appointment ? 'Choose another appointment' : 'Choose another seating'}<Icon name="arrow-right"/>
          </ActionLink> : <StatusActions locale={locale} state={state} reselectHref={appointment?.reselectHref}/>}
        </> : <>
          <h1 className="cp-heading-1">{heading}</h1>
          {payment && <p className="cp-body">{fr ? 'Étape 3 sur 4' : 'Step 3 of 4'} · {percent} · FCFA</p>}
          {state === 'checkout' && <>
            <p className="cp-body">{fr ? 'Étape 2 sur 4 · ' + (summary?.held.fr ?? 'Créneau retenu') : 'Step 2 of 4 · ' + (summary?.held.en ?? (appointment?'Appointment held':'Table held'))}</p>
            <Submit intent="guest">{fr ? 'Continuer sans compte' : 'Continue as a guest'}</Submit>
          </>}
          {(state === 'guest' || state === 'member') && <>
            <p className="cp-body">{contact.name} · {contact.email}</p>
            <Submit intent="payment">{fr ? 'Valider mes coordonnées' : 'Confirm my details'}</Submit>
          </>}
        </>}
        {showDeadline && <Deadline locale={locale} hold={hold} appointment={appointment} summary={summary} retry={state === 'decline'}/>}
      </div>

      {payment && receipt}
      <div className={s.options}>
        {state === 'checkout' && <Choice locale={locale} intent="member" icon="user"
          title={fr ? 'Se connecter' : 'Sign in'} detail={fr ? 'Accéder à un compte simulé' : 'Use a simulated account'} />}
        {editing && <ContactEditor {...props}/>}
        {(state === 'guest' || state === 'member') && <Choice locale={locale} intent="edit"
          icon="sparkle" title={fr ? 'Modifier' : 'Edit details'} detail={contact.name}/>}
        {payment && <Payment {...props} deposit={amounts.deposit}/>}
        {!result && state !== 'checkout' && <Choice locale={locale} intent="privacy" icon="shield-check"
          title={fr ? 'Confidentialité' : 'Privacy'} detail={fr ? 'Revenir à votre réservation après lecture' : 'Return to your booking after reading'} />}
        {payment && changeSelection}
        {result && <>
          <Choice locale={locale} icon="ticket" href={shellPath(locale,'contact')}
            title={fr ? 'Contacter l’équipe' : 'Contact the team'} detail={tracking}/>
          <Timeline locale={locale} steps={[
            {state:'done', title:summary?summary.title:appointment?(fr?'Demande de rendez-vous':'Appointment request'):(fr ? 'Demande de table' : 'Table request'), detail:seating},
            {state:confirmed ? 'done' : state === 'pending' ? 'current' : 'issue',
              title:(fr ? 'Acompte · ' : 'Deposit · ')+amounts.deposit, detail:result[fr ? 1 : 2]},
          ]}/>
        </>}
      </div>

      {!payment && receipt}
    </form>
  </div>;
}
