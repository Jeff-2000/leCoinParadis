import {ActionLink,Link} from '@/components/controls/actions';
import {translator} from '@/i18n/locales';
import {Icon} from '@/components/Icon';
import {business} from '@/config/business';
import {venueShell} from '@/config/venue-shell';
import type {Locale} from '@/i18n/locales';
import {shellPath,shellRoutes,type ShellRoute} from '@/i18n/shell-routes';
import {art,bilingual,images,serviceRoutes,services,type Service} from './content';
import {ActionBand,Hero,Intro,MapCard,RouteAction,SectionTitle,VenueFacts,Visual} from './editorial';
import s from './brand.module.css';

function summaries(locale:Locale) {
  const l=bilingual(locale);
  return {
    restaurant:l('Une table pour se retrouver, du repas au dessert.','A table to gather around from the first course to dessert.'),
    beauty:l('Coiffure, soins esthétiques et mise en beauté.','Hair styling, beauty treatments and finishing touches.'),
    wellness:l('Une pause au rythme des massages et du jacuzzi.','Take time out for a massage or a jacuzzi session.'),
    stays:l('Un séjour à préparer avec l’équipe du lieu.','Plan your stay with the venue team.'),
    music:l('Piano et chant, à la séance ou en forfait.','Piano and singing, with single lessons and packages.'),
    upcoming:l('Studio de musique et location de véhicules, en préparation.','Music studio and vehicle hire, in preparation.'),
  };
}

function ExperienceCard({locale,route}: {locale:Locale; route:Service|'upcoming'}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const current=route==='upcoming'?null:services[route];
  return <article data-reveal className={s.experienceCard}>
    {current && <Visual image={current.image} position={route==='beauty'?'50% 58%':undefined}/>}
    <div className={s.cardBody}>
      <p className="cp-eyebrow"><Icon name={current?.icon??'hourglass'} size={17}/>{route==='upcoming'?l('En préparation','In preparation'):l('Le Coin Paradis','Le Coin Paradis')}</p>
      <h3 className="cp-heading-2">{t(shellRoutes[route].label)}</h3>
      <p className="cp-body">{summaries(locale)[route]}</p>
      <Link href={shellPath(locale,route)} aria-label={l('Découvrir · ','Explore · ')+t(shellRoutes[route].label)}>{l('Découvrir','Explore')}</Link>
    </div>
  </article>;
}

export function Home({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const book=shellPath(locale,'book');
  return <>
    <Hero home label={t('t/522')} title={t('t/321')} signature="Paradis"
      description={l('Restaurant, esthétique et coiffure à Cocody. Découvrez aussi le bien-être, l’hébergement et les cours de piano et de chant.','Dining, beauty and hair in Cocody. Discover wellness, stays, and piano and singing lessons.')}
      context={<p className={s.homeHours+' cp-small'}><Icon name="clock" size={16}/>{t('t/166')} · {t('t/194')} · {t('t/002')}</p>}
      actions={<>
        <div className={s.homeDesktopActions}>
          <RouteAction locale={locale} route="table">{t('t/282')}<Icon name="utensils" size={18}/></RouteAction>
          <RouteAction locale={locale} route="treatment" kind="secondary">{t('t/057')}<Icon name="sparkle" size={18}/></RouteAction>
        </div>
        <ActionLink className={s.homeCompactAction} href={book} data-shell-dialog="book-dialog">{t('t/279')}</ActionLink>
        <Link href={venueShell.directionsHref} icon="arrow-up-right">{t('t/363')}</Link>
      </>}
      media={<Visual image={images.hero} signature="Paradis" priority className={s.homeVisual}/>}/>
    <div className={[s.container,s.homeFollow].join(' ')}>
      <Link href={shellPath(locale,'experiences')}>{l('Explorer nos univers','Explore our experiences')}</Link>
    </div>
    <section className={[s.container,s.section].join(' ')}>
      <SectionTitle label={t('t/488')} title={l('À table ou au salon.','At the table or in the salon.')}>
        {l('Deux façons de commencer votre visite.','Two ways to start your visit.')}
      </SectionTitle>
      <div className={s.cardsTwo}>{(['restaurant','beauty'] as const).map(route=><ExperienceCard key={route} locale={locale} route={route}/>)}</div>
    </section>
    <section className={[s.container,s.section].join(' ')}>
      <div className={s.collection}>
        <SectionTitle title={l('Il y a toujours une autre façon d’en profiter.','There’s always another way to enjoy it.')}/>
        <div className={s.cardsThree}>{(['wellness','stays','music'] as const).map(route=><ExperienceCard key={route} locale={locale} route={route}/>)}</div>
        <div className={s.collectionNote}>
          <p className="cp-body">{summaries(locale).upcoming}</p>
          <Link href={shellPath(locale,'upcoming')}>{t('t/381')}</Link>
        </div>
      </div>
    </section>
    <section className={[s.container,s.section,s.editorialCenter].join(' ')}>
      <SectionTitle label={l('Le lieu','The venue')} title={l('Un refuge urbain à Abidjan.','An urban retreat in Abidjan.')}>
        {l('Une adresse pour se retrouver, prendre soin de soi et découvrir une autre façon de passer du temps à Cocody.','A place to meet, take time for yourself and discover another way to spend time in Cocody.')}
      </SectionTitle>
      <Link href={shellPath(locale,'venue')}>{l('Découvrir le lieu','Discover the venue')}</Link>
    </section>
    <VisitSection locale={locale}/>
  </>;
}

export function Experiences({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  return <>
    <Intro label={t('t/488')} title={t('t/321')} signature={l('Univers','Experiences')}
      description={l('De la table au salon, d’une pause bien-être à une leçon de musique, choisissez votre prochaine visite.','From dining and beauty to a wellness break or a music lesson, choose your next visit.')}/>
    <div className={s.container}>
      <nav className={s.index} aria-label={l('Explorer par envie','Explore by interest')}>
        <Link href="#tous" icon={null}>{l('Tout','All')}</Link>
        <Link href="#reserver" icon={null}>{l('Réservation','Booking')}</Link>
        <Link href="#sur-demande" icon={null}>{l('Sur demande','On request')}</Link>
        <Link href="#preparation" icon={null}>{t('t/381')}</Link>
      </nav>
      <div id="tous">
        <section id="reserver" className={s.listSection}>
          <SectionTitle title={l('La table et le salon','Dining and beauty')}/>
          <div className={s.cardsTwo}>{serviceRoutes.slice(0,2).map(route=><ExperienceCard key={route} locale={locale} route={route}/>)}</div>
        </section>
        <section id="sur-demande" className={s.listSection}>
          <SectionTitle title={l('D’autres façons de profiter du lieu','More ways to enjoy your visit')}/>
          <div className={s.cardsThree}>{serviceRoutes.slice(2).map(route=><ExperienceCard key={route} locale={locale} route={route}/>)}</div>
        </section>
        <section id="preparation" className={s.listSection}>
          <SectionTitle title={t('t/381')}/>
          <div className={s.cardsTwo}><UpcomingCard locale={locale} route="studio"/><UpcomingCard locale={locale} route="vehicles"/></div>
        </section>
      </div>
    </div>
    <ActionBand title={l('Une adresse, plusieurs envies.','One address, so much to explore.')} description={business.location} signature={l('Univers','Explore')}>
      <RouteAction locale={locale} route="venue" kind="secondary">{l('Découvrir le lieu','Explore the venue')}</RouteAction>
      <ActionLink href={venueShell.directionsHref} kind="outline">{t('t/363')}</ActionLink>
    </ActionBand>
  </>;
}

function VisitSection({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  return <section className={[s.container,s.section,s.visitGrid].join(' ')}>
    <div>
      <SectionTitle label={l('Accès','Directions')} title={l('Venir au Coin Paradis','Visit Le Coin Paradis')}/>
      <VenueFacts locale={locale}/>
      <Link href={shellPath(locale,'contact')}>{l('Accès et contact','Contact and directions')}</Link>
    </div>
    <MapCard locale={locale}/>
  </section>;
}

function UpcomingCard({locale,route,media=true}: {locale:Locale; route:Extract<ShellRoute,'studio'|'vehicles'>; media?:boolean}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const studio=route==='studio';
  return <article data-reveal className={s.upcomingCard}>
    {media && <Visual image={art[route]}/>}
    <div className={s.cardBody}>
      <p className="cp-eyebrow"><Icon name={studio?'music':'car'} size={20}/>{l('En préparation','In preparation')}</p>
      <h3 className="cp-heading-2">{t(shellRoutes[route].label)}</h3>
      <p className="cp-body">{studio?l('Un espace consacré à la musique, en préparation.','A space dedicated to music, currently in preparation.'):
        l('Une offre de mobilité en préparation.','A vehicle hire service, currently in preparation.')}</p>
      <Link href={shellPath(locale,route)} icon="bell" aria-label={l('Me tenir informé · ','Keep me informed · ')+t(shellRoutes[route].label)}>{l('Me tenir informé','Keep me informed')}</Link>
    </div>
  </article>;
}

export function Upcoming({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  return <>
    <Intro label={t('t/381')} title={l('Deux univers en préparation','Two experiences in preparation')} signature={l('Bientôt','Soon')}
      description={l('Le studio de musique et la location de véhicules sont en préparation.','The music studio and vehicle hire service are in preparation.')}/>
    <section className={[s.container,s.listSection].join(' ')}>
      <div className={s.cardsTwo}>
        <UpcomingCard locale={locale} route="studio" media={false}/>
        <UpcomingCard locale={locale} route="vehicles" media={false}/>
      </div>
    </section>
  </>;
}

export function Contact({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  return <>
    <Hero label={t('t/015')} title={t('t/350')} signature={l('Accès','Visit')}
      description={business.location}
      actions={<>
        <ActionLink href={venueShell.directionsHref}>{t('t/363')}</ActionLink>
        <ActionLink href={venueShell.phoneHref} kind="secondary">{t('t/032')}</ActionLink>
      </>}
      media={<MapCard locale={locale}/>}/>
    <section className={[s.container,s.listSection].join(' ')}>
      <SectionTitle title={l('Préparer votre visite','Plan your visit')}/>
      <VenueFacts locale={locale} showDress/>
    </section>
    <section className={[s.container,s.section,s.visitGrid].join(' ')}>
      <SectionTitle label={t('t/382')} title={l('Une question, une demande ?', 'A question or a request?')}>
        {l('Pour préparer une visite ou découvrir les prestations, écrivez à l’équipe.', 'For help planning a visit or exploring the services, write to the team.')}
      </SectionTitle>
      <div className={s.catalogueCard}>
        <Icon name="message"/>
        <p className="cp-body">{l('Découvrez l’aperçu du formulaire de contact.', 'Preview the enquiry form.')}</p>
        <RouteAction locale={locale} route="enquiry">{t('t/382')}</RouteAction>
      </div>
    </section>
  </>;
}
