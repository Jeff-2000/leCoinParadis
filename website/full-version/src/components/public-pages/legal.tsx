import {Link} from '@/components/controls/actions';
import {bilingual} from '@/components/brand-pages/content';
import {business} from '@/config/business';
import type {Locale} from '@/i18n/locales';
import b from '@/components/brand-pages/brand.module.css';
import s from './legal.module.css';

export type LegalRoute='terms'|'privacy'|'legal'|'cookies';

export function LegalPage({locale,route}:{locale:Locale;route:LegalRoute}) {
  const l=bilingual(locale);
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
      ['contact',l('Contact','Contact')],
    ]},
    legal:{title:l('Mentions légales','Legal notice'),sections:[
      ['identite',l('Éditeur du site','Publisher')],
      ['hebergement',l('Hébergement et publication','Hosting and publication')],
      ['contact',l('Contact','Contact')],
    ]},
    cookies:{title:l('Cookies et préférences','Cookies and preferences'),sections:[
      ['apparence',l('Préférence d’apparence','Appearance preference')],
      ['gestion',l('Modifier la préférence','Change the preference')],
    ]},
  };
  const page=pages[route];
  return <main id="main-content" className={b.container+' '+s.page} tabIndex={-1}>
    <header className={s.header}>
      <p className="cp-eyebrow">Le Coin Paradis</p>
      <h1 className="cp-display-l">{page.title}</h1>
      <p className="cp-small">{l('Dernière mise à jour de cette page','Page last updated')} · <time dateTime="2026-12-13">{l('13 décembre 2026','13 December 2026')}</time></p>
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
            id==='apparence'?<p className="cp-body">{l('Ce site conserve uniquement la préférence d’apparence dans le stockage de l’onglet en cours.',
              'This site stores only your appearance preference in the current browser tab.')}</p>:
            id==='gestion'?<p className="cp-body">{l('Utilisez le bouton d’apparence pour choisir Clair, Sombre ou Système. Le choix Système efface la préférence de l’onglet.',
              'Use the appearance control to choose Light, Dark or System. Choosing System clears the tab preference.')}</p>:
            <p className={s.open+' cp-body'}>À compléter par le client / To be completed by the client</p>}
        </section>)}
      </div>
    </div>
  </main>;
}
