import {Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {bilingual} from '@/components/brand-pages/content';
import {business,sample} from '@/config/business';
import {venueShell} from '@/config/venue-shell';
import {safeNext} from '@/server/account/access';
import {expandedEnabled} from '@/server/booking/expanded';
import {shellPath} from '@/i18n/shell-routes';
import type {Locale} from '@/i18n/locales';
import type {ReactNode} from 'react';
import b from '@/components/brand-pages/brand.module.css';
import s from './legal.module.css';

export type LegalRoute='terms'|'privacy'|'legal'|'cookies';
type Section={id:string;label:string;content:ReactNode};

function StorageLedger({locale}:{locale:Locale}) {
  const l=bilingual(locale);
  const session=l('Session du navigateur','Browser session');
  const rows=[
    ['cp-visit',l('Rattache la réservation en cours à ce navigateur.','Links the booking in progress to this browser.'),session],
    ['cp-contact / cp-…-contact',l('Mémorise l’étape des coordonnées de la réservation.','Remembers the booking details step.'),session],
  ];
  if(expandedEnabled())rows.push(
    ['cp-…-contact-mask',l('Affiche votre prénom et une adresse masquée pendant le paiement.','Shows your first name and a masked address during payment.'),session],
    ['cp-account',l('Garde votre connexion à Mon espace.','Keeps you signed in to My bookings.'),l('7 jours (aperçu)','7 days (preview)')],
    ['cp-guest',l('Accès invité à une réservation ou un devis.','Guest access to one booking or quote.'),'30 min'],
    ['cp-quote-draft',l('Conserve votre demande de devis si l’envoi échoue.','Keeps your quote request if sending fails.'),'10 min'],
  );
  return <dl className={s.ledger}>{rows.map(([name,purpose,duration])=>
    <div key={name}><dt><code>{name}</code></dt><dd>{purpose}<small>{duration}</small></dd></div>)}</dl>;
}

export function LegalPage({locale,route,from}:{locale:Locale;route:LegalRoute;from?:string}) {
  const l=bilingual(locale);
  const back=from?safeNext(from,''):'';
  const contact=<div className={s.inlineLinks}>
    <Link href={shellPath(locale,'contact')} icon="arrow-right">{l('Écrire au Coin Paradis','Contact Le Coin Paradis')}</Link>
    <Link href={venueShell.phoneHref} icon="phone">{venueShell.phone}</Link>
  </div>;
  const identity=<dl className={s.ledger}>
    <div><dt>{l('Dénomination','Registered name')}</dt><dd>Coin Paradis, SARLU</dd></div>
    <div><dt>RCCM</dt><dd>2014-M1</dd></div>
    <div><dt>{l('Adresse du lieu','Venue address')}</dt><dd>{business.location}</dd></div>
  </dl>;
  const mapDisclosure=<>
    <p>{l('La carte de la page Contact ou de la page Le lieu charge un contenu externe quand vous choisissez de l’ouvrir. La page Contact utilise OpenStreetMap. La page Le lieu utilise Google Maps.',
      'The interactive map on Contact or The venue loads external content when you choose to open it. Contact uses OpenStreetMap. The venue uses Google Maps.')}</p>
    <p>{l('Si vous choisissez « Utiliser ma position », le navigateur vous demande votre autorisation. Le site calcule la distance à vol d’oiseau dans votre navigateur et ne conserve pas vos coordonnées. Si la carte personnalisée est active, la zone de carte affichée peut inclure votre position.',
      'If you choose “Use my location,” your browser asks for permission. The site calculates straight-line distance in your browser and does not store your coordinates. When the custom map is active, its displayed area may include your location.')}</p>
  </>;
  const pages:Record<LegalRoute,{title:string;intro:string;icon:string;sections:Section[]}> = {
    legal:{title:l('Mentions légales','Legal notice'),icon:'document',
      intro:l('Les informations d’identification du Coin Paradis et les moyens de joindre l’équipe au sujet de ce site.',
        'The identity of Le Coin Paradis and how to reach the team about this website.'),sections:[
        {id:'identite',label:l('Éditeur du site','Publisher'),content:identity},
        {id:'hebergement',label:l('Hébergement et publication','Hosting and publication'),content:<>
          <p>{l('Cette version sert à la revue privée du site. Le nom et les coordonnées de l’hébergeur définitif ainsi que le responsable de publication seront indiqués après validation.',
            'This version is for private site review. The final hosting provider, its contact details and the person responsible for publication will be listed once confirmed.')}</p>
          <p>{l('Les photographies et portraits du site sont soumis à validation avant publication. Les images d’ambiance illustrent le concept du lieu.',
            'Photography and portraits are subject to approval before publication. Mood imagery illustrates the venue concept.')}</p>
        </>},
        {id:'contact',label:l('Contact','Contact'),content:<><p>{l('Pour une question concernant le site, son contenu ou une demande de correction, contactez l’équipe.',
          'For questions about the site, its content or a correction request, contact the team.')}</p>{contact}</>},
      ]},
    privacy:{title:l('Confidentialité','Privacy'),icon:'shield-check',
      intro:l('Les informations utilisées pour répondre à une demande, gérer un parcours de réservation ou vous aider à retrouver votre visite.',
        'The information used to respond to an enquiry, manage a booking flow or help you retrieve your visit.'),sections:[
        {id:'identite',label:l('Qui traite les données','Who handles your data'),content:identity},
        {id:'donnees',label:l('Données et finalités','Data and purposes'),content:<>
          <p>{l('Une demande utilise les informations que vous choisissez de transmettre, notamment vos coordonnées, le service souhaité et la date proposée. Le lien de connexion sert à retrouver les démarches associées à votre adresse.',
            'An enquiry uses the information you choose to send, including contact details, the service and the proposed date. A sign-in link lets you retrieve activity associated with your address.')}</p>
          <p>{l('Dans l’aperçu privé, les messages de démonstration restent dans un bac d’envoi local. Utilisez des coordonnées fictives pour vos essais.',
            'In the private preview, demonstration messages stay in a local outbox. Use fictional contact details for testing.')}</p>
        </>},
        {id:'conservation',label:l('Conservation et destinataires','Retention and recipients'),content:<>
          <p>{l('Les cookies de session servent à retrouver la démarche en cours. Le site présente une liste des cookies et du stockage local utilisés dans cet aperçu.',
            'Session cookies identify the current flow. The site lists the cookies and local storage used in this preview.')}</p>
          <p>{l('Les durées de conservation définitives et la liste des prestataires de production restent à confirmer avant ouverture.',
            'Final retention periods and production service providers remain subject to confirmation before launch.')}</p>
        </>},
        {id:'carte',label:l('Carte interactive','Interactive map'),content:mapDisclosure},
        {id:'contact',label:l('Vos demandes','Your requests'),content:<><p>{l('Contactez l’équipe pour obtenir des informations sur vos données ou demander leur correction ou leur suppression. Évitez d’envoyer un mot de passe, des données de carte ou des documents sensibles via le formulaire.',
          'Contact the team to ask about your data or request a correction or deletion. Avoid sending a password, card details or sensitive documents through the form.')}</p>{contact}</>},
      ]},
    terms:{title:l('Conditions de réservation','Booking terms'),icon:'calendar',
      intro:l('De la demande de créneau à la confirmation, voici les étapes du parcours et les moyens de joindre l’équipe.',
        'From requesting a time to receiving a confirmation, here are the booking steps and how to reach the team.'),sections:[
        {id:'reserver',label:l('Demandes et confirmations','Requests and confirmations'),content:<>
          <p>{l('Choisissez une prestation et un créneau, puis vérifiez les coordonnées et le récapitulatif. Une demande ou un devis ne confirme pas à lui seul la prestation.',
            'Choose a service and time, then review your contact details and summary. An enquiry or quote alone does not confirm the service.')}</p>
          <p>{l('La confirmation indique le créneau et la référence à conserver. En cas de paiement en attente, consultez l’état de la réservation avant de réessayer.',
            'Confirmation shows the time and the reference to keep. If payment is pending, check the booking status before retrying.')}</p>
        </>},
        {id:'prix',label:l('Prix et règlement','Prices and payment'),content:<>
          <p>{l(`L’aperçu montre un acompte simulé de ${business.depositPercent} % en FCFA et une retenue de créneau pouvant durer jusqu’à ${sample.holdMinutes} minutes. Le récapitulatif affiche les montants et le délai.`,
            `The preview shows a simulated ${business.depositPercent}% deposit in CFA francs and a time hold of up to ${sample.holdMinutes} minutes. The summary shows the amounts and deadline.`)}</p>
          <p>{l('Les paiements de cet aperçu sont simulés. Aucun débit réel n’est effectué.',
            'Payments in this preview are simulated. No real charge is made.')}</p>
        </>},
        {id:'annulation',label:l('Modification et annulation','Changes and cancellation'),content:<>
          <p>{l('Pour demander une modification ou une annulation, indiquez votre référence et la date prévue. L’équipe vous indiquera les possibilités selon le service et la disponibilité.',
            'To request a change or cancellation, provide your reference and scheduled date. The team will explain the available options for the service and time.')}</p>
          <p>{l('Les délais d’annulation, règles d’absence et modalités de remboursement doivent être confirmés par le Coin Paradis avant la mise en service.',
            'Cancellation windows, no-show rules and refund terms must be confirmed by Le Coin Paradis before launch.')}</p>
        </>},
        {id:'assistance',label:l('Assistance','Support'),content:<><p>{l('En cas de problème avec une demande ou un règlement, transmettez la référence de réservation. Ne communiquez pas vos identifiants ni vos données de paiement.',
          'If you have a problem with an enquiry or payment, provide your booking reference. Do not share sign-in credentials or payment details.')}</p>{contact}</>},
      ]},
    cookies:{title:l('Cookies et préférences','Cookies and preferences'),icon:'monitor',
      intro:l('Les cookies qui maintiennent votre démarche et la préférence d’apparence enregistrée dans cet onglet.',
        'The cookies that carry your flow from step to step and the appearance preference stored in this tab.'),sections:[
        {id:'necessaires',label:l('Cookies nécessaires','Necessary cookies'),content:<><p>{l('Ces cookies permettent de continuer une réservation ou de retrouver son compte. Le site ne les utilise pas pour la publicité.',
          'These cookies let you continue a booking or retrieve your account. The site does not use them for advertising.')}</p><StorageLedger locale={locale}/></>},
        {id:'apparence',label:l('Préférence d’apparence','Appearance preference'),content:<p>{l('La préférence d’apparence est conservée uniquement dans le stockage de l’onglet en cours, pas dans un cookie.',
          'Your appearance preference is kept only in the current tab’s storage, not in a cookie.')}</p>},
        {id:'gestion',label:l('Modifier la préférence','Change the preference'),content:<>
          <p>{l('Utilisez le bouton d’apparence pour choisir Clair, Sombre ou Système. Le choix Système efface la préférence de l’onglet.',
            'Use the appearance control to choose Light, Dark or System. Choosing System clears the tab preference.')}</p>
          <p>{l('Vous pouvez aussi supprimer les données du site depuis votre navigateur. Cela peut vous déconnecter ou interrompre une démarche en cours.',
            'You can also clear site data in your browser. This may sign you out or interrupt a flow in progress.')}</p>
        </>},
        {id:'carte',label:l('Carte interactive','Interactive map'),content:mapDisclosure},
      ]},
  };
  const page=pages[route];
  return <main id="main-content" className={b.container+' '+s.page} tabIndex={-1}>
    {back && <div className={s.return}><Link href={back} icon="arrow-left">{l('Revenir à ma démarche','Back to where I was')}</Link></div>}
    <header className={s.header}>
      <div className={s.headerCopy}>
        <p className="cp-eyebrow">Le Coin Paradis</p>
        <h1 className="cp-display-l">{page.title}</h1>
        <p className="cp-body">{page.intro}</p>
        <div className={s.meta}><span>{l('Projet pour validation','Draft for review')}</span><time dateTime="2026-12-15">{l('15 décembre 2026','15 December 2026')}</time></div>
      </div>
      <div className={s.seal} aria-hidden="true"><Icon name={page.icon} size={62}/></div>
    </header>
    <div className={s.body}>
      <nav className={s.contents} aria-label={l('Sommaire','Contents')}>
        <p className="cp-eyebrow">{l('Sommaire','Contents')}</p>
        {page.sections.map(({id,label},i)=><a key={id} href={'#'+id} className="cp-label"><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{label}</a>)}
      </nav>
      <div className={s.document}>
        {page.sections.map(({id,label,content},i)=><section key={id} id={id} aria-labelledby={id+'-heading'} className={s.clause}>
          <span className={s.number+' cp-eyebrow'} aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
          <div><h2 id={id+'-heading'} className="cp-heading-2">{label}</h2><div className={s.prose+' cp-body'}>{content}</div></div>
        </section>)}
      </div>
    </div>
  </main>;
}
