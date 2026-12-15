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

function ExperienceCard({locale,route,number,status}: {locale:Locale; route:Service|'upcoming'; number?:number; status?:string}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const current=route==='upcoming'?null:services[route];
  return <article data-reveal className={s.experienceCard}>
    {current && <Visual image={current.image} position={route==='beauty'?'50% 58%':undefined}/>}
    <div className={s.cardBody}>
      <p className={s.cardMeta}>{number&&<span className={'cp-eyebrow '+s.cardNumber}>{String(number).padStart(2,'0')}</span>}
        <span className={'cp-small '+s.status}><Icon name={current?.icon??'hourglass'} size={16}/>{status??'Le Coin Paradis'}</span></p>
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
      media={<Visual image={images.hero} priority className={s.homeVisual}/>}/>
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

export function Experiences({locale,category=''}: {locale:Locale;category?:string}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const groups=[
    {key:'booking',title:l('La table et le salon','Dining and beauty'),badge:l('Réservation','Booking'),routes:serviceRoutes.slice(0,2)},
    {key:'request',title:l('D’autres façons de profiter du lieu','More ways to enjoy your visit'),badge:l('Sur demande','On request'),routes:serviceRoutes.slice(2)},
  ];
  const filters=[
    ['',l('Tout','All'),7],['booking',l('Réservation','Booking'),2],
    ['request',l('Sur demande','On request'),3],['soon',t('t/381'),2],
  ] as const;
  const steps=[
    [l('Choisissez un univers','Choose an experience'),l('Découvrez les prestations et les informations pratiques.','Explore the services and practical details.')],
    [l('Préparez votre visite','Plan your visit'),l('Consultez le parcours de réservation ou contactez l’équipe.','Explore the booking preview or contact the team.')],
    [l('Venez au Coin Paradis','Visit Le Coin Paradis'),business.location],
  ];
  return <>
    <Intro label={t('t/488')} title={t('t/321')} signature={l('Univers','Experiences')}
      description={l('De la table au salon, d’une pause bien-être à une leçon de musique, choisissez votre prochaine visite.','From dining and beauty to a wellness break or a music lesson, choose your next visit.')}/>
    <div id="univers" className={s.container}>
      <nav className={s.index} aria-label={l('Explorer par envie','Explore by interest')}>
        {filters.map(([key,label,count])=><Link key={key} icon={null} aria-current={category===key?'page':undefined}
          href={shellPath(locale,'experiences')+(key?'?category='+key:'')+'#univers'}>{label} · {count}</Link>)}
      </nav>
      {groups.filter(group=>!category||category===group.key).map(group=>
        <section id={group.key} key={group.key} className={s.listSection}>
          <SectionTitle title={group.title}/>
          <div className={group.routes.length===2?s.cardsTwo:s.cardsThree}>{group.routes.map(route=>
            <ExperienceCard key={route} locale={locale} route={route} number={serviceRoutes.indexOf(route)+1} status={group.badge}/>)}</div>
        </section>)}
      {(!category||category==='soon')&&<section id="preparation" className={s.listSection}>
        <SectionTitle title={t('t/381')}/>
        <div className={s.cardsTwo}><UpcomingCard locale={locale} route="studio"/><UpcomingCard locale={locale} route="vehicles"/></div>
      </section>}
    </div>
    <section className={s.container+' '+s.section}>
      <SectionTitle title={l('Comment ça se passe ?', 'How does it work?')}/>
      <ol className={s.visitSteps}>{steps.map(([title,body],i)=><li key={title} data-reveal>
        <p className="cp-eyebrow">0{i+1}</p><h3 className="cp-heading-2">{title}</h3><p className="cp-body">{body}</p>
      </li>)}</ol>
    </section>
    <ActionBand title={l('Une adresse, plusieurs envies.','One address, so much to explore.')} description={business.location}>
      <RouteAction locale={locale} route="venue" kind="secondary">{l('Découvrir le lieu','Explore the venue')}</RouteAction>
      <ActionLink href={venueShell.directionsHref} kind="outline">{t('t/363')}</ActionLink>
    </ActionBand>
  </>;
}

export function experienceCategory(value:unknown) {
  if(value==='booking'||value==='request'||value==='soon')return value;
  return '';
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

function UpcomingCard({locale,route}: {locale:Locale; route:Extract<ShellRoute,'studio'|'vehicles'>}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const studio=route==='studio';
  return <article data-reveal className={s.upcomingCard}>
    <Visual image={art[route]}/>
    <div className={s.cardBody}>
      <p className="cp-eyebrow"><span className={s.cardNumber}>{studio?'06':'07'}</span><Icon name={studio?'music':'car'} size={20}/>{l('En préparation','In preparation')}</p>
      <h3 className="cp-heading-2">{t(shellRoutes[route].label)}</h3>
      <p className="cp-body">{studio?l('Un espace consacré à la musique, en préparation.','A space dedicated to music, currently in preparation.'):
        l('Une offre de mobilité en préparation.','A vehicle hire service, currently in preparation.')}</p>
      <Link href={shellPath(locale,route)} icon="bell" aria-label={l('Me tenir informé · ','Keep me informed · ')+t(shellRoutes[route].label)}>{l('Me tenir informé','Keep me informed')}</Link>
    </div>
  </article>;
}
