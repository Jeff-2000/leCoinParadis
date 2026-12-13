import {cookies} from 'next/headers';
import type {Locale} from '@/i18n/locales';
import {accountPath} from '@/i18n/account-routes';
import {shellPath} from '@/i18n/shell-routes';
import {draftCookie} from '@/server/account/access';
import {quoteServices} from '@/server/booking/quote';
import {Link} from '@/components/controls/actions';
import {Notice} from './Journey';
import c from '@/components/controls/controls.module.css';
import s from './journeys.module.css';

const names:Record<string,[string,string]>={beauty:['Beauté','Beauty'],wellness:['Bien-être','Wellness'],stay:['Séjour','Stay'],
  restaurant:['Restaurant','Restaurant'],lesson:['Piano et chant','Piano and singing'],other:['Autre demande','Other request']};

// Private preview: the quote request is recorded and appears in the local outbox. Nothing is held.
export async function QuoteRequest({locale,context,service,issue}:{locale:Locale;context?:string|null;service?:string;issue?:string|null}) {
  const fr=locale==='fr';
  const l=(a:string,c:string)=>fr?a:c;
  const jar=await cookies();
  let draft:Record<string,string>={};
  try { draft=JSON.parse(decodeURIComponent(jar.get(draftCookie)?.value??'%7B%7D')); } catch { draft={}; }
  return <QuoteForm locale={locale} draft={draft} context={context} service={service} issue={issue} l={l}/>;
}

function QuoteForm({locale,draft,context,service,issue,l}:{locale:Locale;draft:Record<string,string>;context?:string|null;
  service?:string;issue?:string|null;l:(a:string,c:string)=>string}) {
  const chosen=quoteServices.find(item=>item===(draft.service||service))??'other';
  return <form className={s.form} action={'/'+locale+'/journey-action'} method="post">
    <input type="hidden" name="intent" value="quote-request"/>
    {context && <input type="hidden" name="context" value={context}/>}
    <IssueNotice locale={locale} issue={issue}/>
    <label>{l('Prestation','Service')}
      <select name="service" defaultValue={chosen}>{quoteServices.map(item=><option key={item} value={item}>{names[item]?.[locale==="fr"?0:1]}</option>)}</select>
    </label>
    <label>{l('Votre demande','Your request')}
      <textarea name="summary" required minLength={5} maxLength={600} defaultValue={draft.summary??context??''}
        aria-describedby="quote-summary-hint"/>
      <span className="cp-small" id="quote-summary-hint">{l('Occasion, nombre de personnes, souhaits. 5 caractères minimum.','Occasion, number of people, wishes. At least 5 characters.')}</span>
    </label>
    <label>{l('Date souhaitée (facultatif)','Preferred date (optional)')}
      <input type="date" name="preferredDate" defaultValue={draft.preferredDate??''}/>
    </label>
    <label>{l('E-mail fictif','Fictional email')}
      <input type="email" name="email" required autoComplete="email" defaultValue={draft.email??''} aria-describedby="quote-email-hint"/>
      <span className="cp-small" id="quote-email-hint">{l('Utilisez une adresse fictive (example.com ou .test).','Use a fictional address (example.com or .test).')}</span>
    </label>
    <label className={s.row}><input type="checkbox" name="consent" value="yes" required/>
      <span>{l('J’accepte que ces informations servent uniquement à préparer ce devis.','I agree that these details are used only to prepare this quote.')}</span>
    </label>
    <p className="cp-small">{l('Aucun créneau n’est bloqué et aucun paiement n’est demandé avant votre acceptation.',
      'Nothing is held and no payment is requested until you accept.')}</p>
    <div className={s.row}>
      <Link href={shellPath(locale,'privacy')+'?'+new URLSearchParams({from:shellPath(locale,'quote')})} icon="shield-check">{l('Confidentialité','Privacy')}</Link>
      <Link href={accountPath(locale,'home')} icon="arrow-right">{l('Mon espace','My bookings')}</Link>
    </div>
    <button type="submit" className={'cp-label '+c.button+' '+c.primary}>{l('Envoyer la demande','Send the request')}</button>
  </form>;
}

const issues:Record<string,[string,string]>={summary:['Décrivez votre demande (5 caractères minimum).','Describe your request (at least 5 characters).'],
  email:['Saisissez une adresse fictive valide.','Enter a valid fictional address.'],consent:['Cochez l’accord pour envoyer la demande.','Tick the agreement to send the request.'],
  service:['Choisissez une prestation.','Choose a service.']};
function IssueNotice({locale,issue}:{locale:Locale;issue?:string|null}) {
  if(!issue)return null;
  const i=locale==='fr'?0:1;
  if(issue==='failed')return <Notice tone="error" focus title={locale==='fr'?'Envoi impossible':'Could not send'}>
    {locale==='fr'?'Vos informations sont conservées. Réessayez.':'Your details are kept. Try again.'}</Notice>;
  return <Notice tone="error" focus title={locale==='fr'?'Vérifiez le formulaire':'Check the form'}>
    <ul>{issue.split(',').filter(key=>issues[key]).map(key=><li key={key}>{issues[key]?.[i]}</li>)}</ul></Notice>;
}
