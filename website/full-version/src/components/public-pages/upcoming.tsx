import {notFound} from 'next/navigation';
import {Shell} from '@/components/shell/Shell';
import {Icon} from '@/components/Icon';
import {Link} from '@/components/controls/actions';
import {Intro,Visual} from '@/components/brand-pages/editorial';
import {art,bilingual} from '@/components/brand-pages/content';
import {shellAlternates,shellPath} from '@/i18n/shell-routes';
import type {Locale} from '@/i18n/locales';
import {ReviewSection} from './ReviewSection';
import b from '@/components/brand-pages/brand.module.css';
import s from './upcoming.module.css';

type Alert='studio'|'vehicles';
type Params=Promise<{locale:string;alert?:string[]}>;
const contexts={
  studio:{icon:'music',fr:'Studio de musique',en:'Music studio'},
  vehicles:{icon:'car',fr:'Location de véhicules',en:'Vehicle hire'},
} as const;

async function context(params:Params,preferred:Locale) {
  const {locale,alert}=await params;
  if(locale!==preferred)notFound();
  if(!alert?.length)return {locale,route:'upcoming'} as const;
  if(alert.length!==1)notFound();
  if(alert[0]==='studio')return {locale,route:'studio'} as const;
  if(alert[0]===(locale==='fr'?'vehicules':'vehicles'))return {locale,route:'vehicles'} as const;
  notFound();
}

export async function upcomingMetadata(params:Params,preferred:Locale) {
  const {locale,route}=await context(params,preferred);
  const title=route==='upcoming'?bilingual(locale)('À venir','Coming soon'):contexts[route][locale];
  return {title:title+' · Le Coin Paradis',alternates:shellAlternates(route)};
}

export async function UpcomingRoute({params,preferred}:{params:Params;preferred:Locale}) {
  const {locale,route}=await context(params,preferred);
  const l=bilingual(locale);
  return <Shell locale={locale} route={route}>
    <main id="main-content" tabIndex={-1} className={b.page} data-public-page="upcoming" data-bientot={locale==='fr'||undefined}>
      <Intro label={l('À venir','Coming soon')} title={route==='upcoming'?
        l('Deux univers en préparation','Two experiences in preparation'):contexts[route][locale]}
        description={l('Le studio de musique et la location de véhicules sont en préparation.','The music studio and vehicle hire are in preparation.')}
        signature={l('Bientôt','Soon')}/>
      <section className={b.container+' '+b.listSection} aria-label={l('Alertes par activité','Activity alerts')}>
        <p className={s.preview+' cp-small'}>{l('Formulaires de démonstration. Utilisez une adresse fictive.','Preview forms. Use a fictional email address.')}</p>
        {route==='upcoming'?<div className={b.cardsTwo}>
          <AlertCard locale={locale} route="studio" entry="upcoming"/>
          <AlertCard locale={locale} route="vehicles" entry="upcoming"/>
        </div>:<>
          <AlertCard locale={locale} route={route} entry={route}/>
          <Link href={shellPath(locale,'upcoming')} icon="arrow-left">{l('Toutes les activités à venir','All upcoming activities')}</Link>
        </>}
      </section>
    </main>
  </Shell>;
}

function AlertCard({locale,route,entry}:{locale:Locale;route:Alert;entry:'upcoming'|Alert}) {
  const l=bilingual(locale);
  const activity=contexts[route];
  return <article className={b.upcomingCard}>
    {entry!=='upcoming'&&<Visual image={art[route]}/>}
    <div className={b.cardBody}>
      <p className="cp-eyebrow"><Icon name={activity.icon}/>{l('En préparation','In preparation')}</p>
      <h2 className="cp-heading-2">{activity[locale]}</h2>
      {entry==='upcoming'&&<Link href={shellPath(locale,route)}>{l('Voir cette activité','Explore this activity')}</Link>}
    </div>
    <ReviewSection id={route} kind={route} locale={locale} permalink={shellPath(locale,entry)}/>
  </article>;
}
