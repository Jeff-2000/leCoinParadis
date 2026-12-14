import {Link} from '@/components/controls/actions';
import {bilingual} from '@/components/brand-pages/content';
import {business} from '@/config/business';
import {safeNext} from '@/server/account/access';
import {expandedEnabled} from '@/server/booking/expanded';
import type {Locale} from '@/i18n/locales';
import b from '@/components/brand-pages/brand.module.css';
import s from './legal.module.css';

export type LegalRoute='terms'|'privacy'|'legal'|'cookies';

// Cookies actually set by this build. Optional analytics or advertising trackers are not used.
function storage(locale:Locale) {
  const l=bilingual(locale);
  const rows:[string,string,string][]=[
    ['cp-visit',l('Rattache la réservation en cours à ce navigateur.','Links the booking in progress to this browser.'),l('Session du navigateur','Browser session')],
    ['cp-contact, cp-…-contact',l('Mémorise l’étape des coordonnées de la réservation.','Remembers the booking details step.'),l('Session du navigateur','Browser session')],
  ];
  if(expandedEnabled())rows.push(
    ['cp-…-contact-mask',l('Affiche votre prénom et une adresse masquée pendant le paiement.','Shows your first name and a masked address during payment.'),l('Session du navigateur','Browser session')],
    ['cp-account',l('Garde votre connexion à Mon espace.','Keeps you signed in to My bookings.'),l('7 jours (aperçu)','7 days (preview)')],
    ['cp-guest',l('Accès invité à une réservation ou un devis.','Guest access to one booking or quote.'),'30 min'],
    ['cp-quote-draft',l('Conserve votre demande de devis si l’envoi échoue.','Keeps your quote request if sending fails.'),'10 min'],
  );
  return <div className="cp-body">
    <p>{l('Ces cookies sont nécessaires au service demandé. Ils sont limités à ce site, protégés et ne servent à aucune mesure d’audience ni publicité.',
      'These cookies are needed for the service you ask for. They stay on this site, are protected and are never used for analytics or advertising.')}</p>
    <ul>{rows.map(([name,purpose,duration])=><li key={name}><code>{name}</code> · {purpose} · {duration}</li>)}</ul>
  </div>;
}

export function LegalPage({locale,route,from}:{locale:Locale;route:LegalRoute;from?:string}) {
  const l=bilingual(locale);
  const back=from?safeNext(from,''):'';
  const pages={
    terms:{title:l('Conditions de réservation','Booking terms'),sections:[
      ['reserver',l('Demandes et confirmations','Requests and confirmations')],
      ['prix',l('Prix et règlement','Prices and payment')],
      ['annulation',l('Modification et annulation','Changes and cancellation')],
      ['assistance',l('Assistance','Support')],
    ]},
    privacy:{title:l('Confidentialité','Privacy'),sections:[
      ['identite',l('Identité','Identity')],
      ['donnees',l('Données et finalités','Data and purposes')],
      ['conservation',l('Conservation et destinataires','Retention and recipients')],
      ['carte',l('Carte interactive','Interactive map')],
      ['contact',l('Contact','Contact')],
    ]},
    legal:{title:l('Mentions légales','Legal notice'),sections:[
      ['identite',l('Éditeur du site','Publisher')],
      ['hebergement',l('Hébergement et publication','Hosting and publication')],
      ['contact',l('Contact','Contact')],
    ]},
    cookies:{title:l('Cookies et préférences','Cookies and preferences'),sections:[
      ['necessaires',l('Cookies nécessaires','Necessary cookies')],
      ['apparence',l('Préférence d’apparence','Appearance preference')],
      ['gestion',l('Modifier la préférence','Change the preference')],
      ['carte',l('Carte interactive','Interactive map')],
    ]},
  };
  const page=pages[route];
  const mapNotice=route==='privacy'||route==='cookies';
  return <main id="main-content" className={b.container+' '+s.page} tabIndex={-1}>
    {back && <Link href={back} icon="arrow-left">{l('Revenir à ma démarche','Back to where I was')}</Link>}
    <header className={s.header}>
      <p className="cp-eyebrow">Le Coin Paradis</p>
      <h1 className="cp-display-l">{page.title}</h1>
      <p className="cp-small">{l('Dernière mise à jour de cette page','Page last updated')} · <time dateTime={mapNotice?'2026-12-14':'2026-12-13'}>{mapNotice?
        l('14 décembre 2026','14 December 2026'):l('13 décembre 2026','13 December 2026')}</time></p>
    </header>
    <div className={s.body}>
      <nav className={s.contents} aria-label={l('Sommaire','Contents')}>
        <p className="cp-eyebrow">{l('Sommaire','Contents')}</p>
        {page.sections.map(([id,label])=><Link key={id} href={'#'+id} icon={null}>{label}</Link>)}
      </nav>
      <div>
        {page.sections.map(([id,label])=><section key={id} id={id} aria-labelledby={id+'-heading'} className={s.clause}>
          <h2 id={id+'-heading'} className="cp-heading-2">{label}</h2>
          {id==='identite'?<div className="cp-body"><p>Coin Paradis, SARLU · RCCM 2014-M1</p><p>{business.location}</p></div>:
            id==='necessaires'?storage(locale):
            id==='prix'?<div className="cp-body"><p>{l('Paramètres de l’aperçu : acompte de 30 % en FCFA calculé par le serveur, solde réglé sur place, créneau retenu 15 minutes pendant le paiement.',
              'Preview settings: a 30% deposit in FCFA calculated by the server, balance paid on site, and the time held for 15 minutes during payment.')}</p>
              <p className={s.open}>{l('Conditions définitives à compléter par le client','Final terms to be completed by the client')}</p></div>:
            id==='donnees'?<div className="cp-body"><p>{l('Dans l’aperçu privé, l’adresse e-mail n’est conservée que sous forme d’empreinte chiffrée pour retrouver une réservation. Les messages restent dans une boîte locale avec une adresse masquée.',
              'In the private preview, the email address is kept only as a keyed fingerprint to find a booking. Messages stay in a local outbox with a masked address.')}</p>
              <p className={s.open}>{l('Finalités et durées définitives à compléter par le client','Final purposes and retention to be completed by the client')}</p></div>:
            id==='apparence'?<p className="cp-body">{l('La préférence d’apparence est conservée uniquement dans le stockage de l’onglet en cours, pas dans un cookie.',
              'Your appearance preference is kept only in the current tab’s storage, not in a cookie.')}</p>:
            id==='carte'?<p className="cp-body">{l('Sur la page Contact, la carte OpenStreetMap charge un contenu externe quand vous choisissez de l’ouvrir sur un appareil compatible. La carte n’utilise ni le message ni les coordonnées saisis dans le formulaire.',
              'On Contact, the OpenStreetMap map loads external content when you choose to open it on a supported device. The map does not use the message or contact details entered in the form.')}</p>:
            id==='gestion'?<p className="cp-body">{l('Utilisez le bouton d’apparence pour choisir Clair, Sombre ou Système. Le choix Système efface la préférence de l’onglet.',
              'Use the appearance control to choose Light, Dark or System. Choosing System clears the tab preference.')}</p>:
            <p className={s.open+' cp-body'}>À compléter par le client / To be completed by the client</p>}
        </section>)}
      </div>
    </div>
  </main>;
}
