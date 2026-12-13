import {catalogue,familyName,priceLabel,rateFrom,treatmentPath,unapproved,type CatalogueKind} from '@/content/catalogue';
import {Signature} from './Signature';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon,type IconName} from '@/components/Icon';
import {venueShell} from '@/config/venue-shell';
import {business} from '@/config/business';
import {translator,type Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import {bilingual,services,type Service} from './content';
import {ActionBand,Hero,Notes,RouteAction,SectionTitle,Visual} from './editorial';
import s from './brand.module.css';

function ServiceFacts({locale,service}: {locale:Locale; service:Service}) {
  const t=translator(locale);
  const l=bilingual(locale);
  return <dl data-reveal className={[s.container,s.serviceFacts].join(' ')}>
    <div><dt className="cp-eyebrow"><Icon name="clock" size={18}/>{t('t/166')}</dt>
      <dd className={s.hours+' cp-small'}>{venueShell.hours.map(([days,time])=><span key={days}>{t(days)} · {t(time)}</span>)}</dd></div>
    <div><dt className="cp-eyebrow"><Icon name="shirt" size={18}/>{l('Tenue','Dress')}</dt>
      <dd className="cp-body">{t(venueShell.dressCode)}</dd></div>
    <div><dt className="cp-eyebrow"><Icon name="calendar" size={18}/>{l('Réservation','Booking')}</dt>
      <dd className="cp-body">{service==='restaurant'||service==='beauty'?
        l('Parcours de réservation en aperçu.','Booking journey preview.'):t('t/298')}</dd></div>
    <div><dt className="cp-eyebrow"><Icon name="map-pin" size={18}/>{l('Adresse','Address')}</dt>
      <dd className="cp-body">{business.location}</dd></div>
  </dl>;
}

export function ServicePage({locale,service}: {locale:Locale; service:Service}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const current=services[service];
  const title=service==='restaurant'?l('À table, au Coin Paradis.','At the table, at Le Coin Paradis.'):t(current.eyebrow);
  const details={
    restaurant:l('Une table pour se retrouver à Cocody. Découvrez un extrait de la carte et préparez votre visite.','A table to gather around in Cocody. Explore a selection from the menu and plan your visit.'),
    beauty:l('Coiffure, esthétique et soins au même endroit. Explorez une sélection du catalogue.','Hair styling, beauty and treatments in one place. Explore a selection from the catalogue.'),
    wellness:t('t/206'),
    stays:t('t/319'),
    music:t('t/093'),
  }[service];
  const signature=l(current.signature[0],current.signature[1]);
  const primary=<RouteAction locale={locale} route={current.destination}>{t(current.action)}</RouteAction>;
  const question=<RouteAction locale={locale} route="contact" kind="secondary">{l('Poser une question','Ask a question')}</RouteAction>;
  const restaurant=service==='restaurant';
  const beauty=service==='beauty';
  const wellness=service==='wellness';
  const count=(kind:CatalogueKind)=>catalogue(kind).length;
  const chip=(icon:IconName,text:string,tone?:'ok')=><li key={text} className="cp-small" data-tone={tone}><Icon name={icon} size={16}/>{text}</li>;
  const chips={
    restaurant:[chip('calendar',l('Réservation en ligne','Book online'),'ok'),chip('utensils',l('4 desserts à la carte','4 desserts on the menu'))],
    beauty:[chip('calendar',l('Réservation en ligne','Book online'),'ok'),chip('scissors',count('treatment')+l(' prestations au catalogue',' treatments in the catalogue'))],
    wellness:[chip('clock',t('t/298')),chip('lotus',count('spa')+l(' prestations',' treatments'))],
    stays:[chip('clock',t('t/298')),chip('bed',l('Dates sur demande','Dates on request'))],
    music:[chip('clock',t('t/298')),chip('music',l('Piano · Chant','Piano · Singing'))],
  }[service];
  return <>
    <Hero label={t(current.eyebrow)+' · Le Coin Paradis'} title={beauty?l('Un moment pour soi.','A moment for yourself.'):title} signature={signature} description={details}
      chips={chips}
      actions={<>{primary}{restaurant?<Link href="#carte">{l('Voir la carte','Explore the menu')}</Link>:
        beauty?<Link href="#familles">{l('Explorer les familles','Explore treatment families')}</Link>:question}</>}
      media={<Visual image={current.image} priority position={beauty?'56% center':undefined}/>}/>
    <ServiceFacts locale={locale} service={service}/>
    {restaurant && <Desserts locale={locale}/>}
    {beauty && <Picks locale={locale} kind="treatment" slugs={['balayage-soin-coiffage','barbe-degradee-serviette-chaude','forfait-manucure-pedicure-gel']}/>}
    {beauty && <BeautySelection locale={locale}/>}
    {wellness && <Picks locale={locale} kind="spa" slugs={['massage-relaxant','massage-4-mains','jacuzzi-instant-romantique-duo']}/>}
    {wellness && <WellnessSelection locale={locale}/>}
    {service==='stays' && <StayPlanning locale={locale}/>}
    {service==='music' && <MusicChoices locale={locale}/>}
    {(restaurant||beauty) && <>
      <Gallery locale={locale} service={service}/>
      <Notes title={l('Questions fréquentes','Frequently asked questions')} items={[
        [restaurant?l('Comment préparer ma réservation ?','How do I plan my booking?'):l('Comment choisir mon soin ?','How do I choose a treatment?'),
          restaurant?l('Consultez les horaires du lieu et appelez l’équipe pour connaître les disponibilités.','Check venue hours and call the team for availability.'):
          l('Parcourez les familles de prestations, puis confirmez la durée et le tarif auprès de l’équipe.','Explore the treatment families, then confirm duration and price with the team.')],
        [l('Où se trouve Le Coin Paradis ?','Where is Le Coin Paradis?'),business.location],
      ]}/>
    </>}
    <ActionBand signature={l(current.band[0],current.band[1])} title={restaurant||beauty?t(current.action):({
        wellness:l('Demander une disponibilité','Ask about availability'),
        stays:l('Une question sur l’hébergement ?','A question about stays?'),
        music:l('Une question sur les cours ?','A question about lessons?'),
      }[service])}
      description={restaurant||beauty?l('Découvrez le parcours en aperçu ou appelez le lieu.','Explore the booking preview or call the venue.'):
      l('L’équipe vous oriente par téléphone.','The team can help by phone.')}>
      <RouteAction locale={locale} route={current.destination} kind="secondary">{t(current.action)}</RouteAction>
      <ActionLink href={venueShell.phoneHref} kind="outline">{t('t/032')}</ActionLink>
    </ActionBand>
  </>;
}

function Desserts({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  const items=[
    l('Crème brûlée vanille','Vanilla crème brûlée'),
    l('Fondant au chocolat','Chocolate fondant'),
    l('Mousse aux 3 chocolats','Three-chocolate mousse'),
    l('Tarte au citron','Lemon tart'),
  ];
  // 86:2149, set as a printed carte: a framed card beside its photograph.
  return <section id="carte" className={[s.container,s.section,s.menu].join(' ')} aria-labelledby="carte-title">
    <Signature word={l('Carte','Menu')} kind="section"/>
    <div className={s.menuAside} data-reveal>
      <p className="cp-eyebrow">{l('La carte','The menu')}</p>
      <h2 id="carte-title" className="cp-display-l">{l('Extrait de la carte','A selection from the menu')}</h2>
      <p className="cp-body">{l('Une sélection de desserts de la maison. La carte complète se découvre sur place.','A selection of house desserts. The full menu awaits you at the venue.')}</p>
      <Visual image={services.restaurant.detail}/>
    </div>
    <div className={s.carte} data-reveal>
      <div className={s.carteHead}>
        <span aria-hidden="true" className={s.ornament}><Icon name="sparkle" size={16}/></span>
        <h3 className="cp-heading-2">{l('Desserts','Desserts')}</h3>
        <p className="cp-small">Le Coin Paradis · Cocody</p>
      </div>
      <ol className={s.dishes}>{items.map((item,i)=><li key={item} data-reveal>
        <span className={s.dishNumber} aria-hidden="true">{['I','II','III','IV'][i]}</span>
        <h4 className={s.dishName}>{item}</h4>
        <span aria-hidden="true" className={s.leader}/>
        <span className={s.dishPrice}>{l('9 000 FCFA','XOF 9,000')}</span>
      </li>)}</ol>
      <p className={s.carteNote+' cp-small'}><Icon name="info" size={16}/>{l('Tarifs à valider par la direction.','Prices to be confirmed by the management.')}</p>
    </div>
  </section>;
}

function Picks({locale,kind,slugs}: {locale:Locale; kind:CatalogueKind; slugs:string[]}) {
  const l=bilingual(locale);
  const all=catalogue(kind);
  const picks=slugs.map(slug=>all.find(item=>item.slug===slug)).filter(item=>item!==undefined);
  const home=shellPath(locale,kind);
  // 113:161. Three catalogue entries, numbered, each with its price note.
  return <section className={[s.container,s.section].join(' ')}>
    <SectionTitle label={l('Au catalogue','In the catalogue')} title={l('Quelques prestations','A few treatments')}/>
    <div className={s.picks}>{picks.map((item,i)=>{
      const from=rateFrom(item);
      const name=locale==='fr'?item.fr:item.en;
      return <a key={item.slug} data-reveal data-cursor={l('Voir la prestation','View treatment')} className={s.pick} href={treatmentPath(locale,kind,item.slug)}>
        <span className={s.pickTop}><span className={s.pickIcon}><Icon name={kind==='spa'?'lotus':'scissors'} size={18}/></span>
          <span className={s.pickNumber} aria-hidden="true" data-n={String(i+1).padStart(2,"0")}/></span>
        <span className="cp-eyebrow">{familyName(item.family,locale)}</span>
        <span className="cp-heading-3">{name}</span>
        <span className="cp-small">{item.duration?item.duration+' min':l('Durée à préciser','Duration to be confirmed')}</span>
        <span className={s.pickPrice}><span className="cp-body-strong">{from===null?l('Sur demande','On request'):(item.variants.length?l('À partir de ','From '):'')+priceLabel(from,locale)}</span>
          <span className="cp-small">{unapproved(locale)}</span><Icon name="arrow-right" size={18}/></span>
      </a>;
    })}</div>
    <Link href={home}>{l('Voir tout le catalogue','View the full catalogue')}</Link>
  </section>;
}

function StayPlanning({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  const t=translator(locale);
  // 114:983. What the team confirms with you, and the way to ask for dates.
  const blocks=[
    ['bed',l('Chambres et capacités','Rooms and capacity'),l('L’équipe vous présente la chambre adaptée à votre séjour.','The team suggests the room that suits your stay.')],
    ['sparkle',l('Équipements','Amenities'),l('Les équipements et services inclus vous sont précisés avec la réponse.','Included amenities and services come with the reply.')],
    ['calendar',l('Tarifs et règles','Rates and terms'),l('Prix par nuit, arrivée, départ et annulation confirmés par l’équipe.','Nightly rate, arrival, departure and cancellation are confirmed by the team.')],
  ] as const;
  return <section className={[s.container,s.section].join(' ')}>
    <SectionTitle label={l('Votre séjour','Your stay')} title={l('Préparer votre séjour','Plan your stay')}/>
    <div className={s.cardsThree}>{blocks.map(([icon,title,body])=><article key={title} data-reveal className={s.catalogueCard}>
      <Icon name={icon} size={24}/><h3 className="cp-heading-2">{title}</h3><p className="cp-body">{body}</p>
    </article>)}</div>
    <div className={s.datesPanel} data-reveal>
      <div><h3 className="cp-heading-2">{l('Choisir vos dates','Choose your dates')}</h3>
        <p className="cp-body">{l('Indiquez votre arrivée et votre départ. L’équipe confirme la disponibilité et le tarif.','Tell us your arrival and departure. The team confirms availability and the rate.')}</p></div>
      <RouteAction locale={locale} route="nights">{t('t/107')}<Icon name="calendar" size={18}/></RouteAction>
    </div>
  </section>;
}

function CatalogueCard({icon,title,body,href,action}: {icon:IconName; title:string; body:string; href:string; action:string}) {
  return <article data-reveal className={s.catalogueCard}>
    <Icon name={icon} size={24}/>
    <h3 className="cp-heading-2">{title}</h3>
    <p className="cp-body">{body}</p>
    <Link href={href} aria-label={action+' · '+title}>{action}</Link>
  </article>;
}

function BeautySelection({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  const href=shellPath(locale,'treatment');
  const groups=[
    [l('Coupes et coiffage','Cuts and styling'),['styling','barber']],
    [l('Coloration','Colour'),['colour','men-colour']],
    [l('Soins et défrisage','Hair treatments and relaxers'),['hair-care','texture']],
    [l('Extensions','Extensions'),['extensions']],
    [l('Curly et wave','Curls and waves'),['curly-wave']],
    [l('Onglerie','Nails'),['nails']],
    [l('Maquillage','Makeup'),['makeup']],
    [l('Épilation','Hair removal'),['hair-removal']],
    [l('Soins du visage','Facials'),['facial']],
    [l('Massages','Massage'),['massage']],
    ['Jacuzzi',['jacuzzi']],
  ] as const;
  const items=[...catalogue('treatment'),...catalogue('spa')];
  return <section id="familles" className={[s.container,s.section].join(' ')} aria-labelledby="beauty-families">
    <h2 id="beauty-families" className="cp-display-l">{l('11 familles de prestations','11 treatment families')}</h2>
    <ol className={s.beautyFamilies}>{groups.map(([name,keys],i)=>{
      const ids:readonly string[]=keys;
      const count=items.filter(item=>ids.includes(item.family)).reduce((total,item)=>total+Math.max(1,item.variants.length),0);
      const kind=i>=9?'spa':'treatment';
      return <li key={name} data-reveal>
        <Link href={shellPath(locale,kind)+'?family='+ids.join(',')+'#'+ids[0]}>
          <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
          <span>{name}<span className="cp-small"> · {count} {l('prestations','treatments')}</span></span>
        </Link>
      </li>;
    })}</ol>
    <Link href={href}>{l('Voir toutes les prestations','View all treatments')}</Link>
  </section>;
}

function WellnessSelection({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  const t=translator(locale);
  const href=shellPath(locale,'spa');
  return <section className={[s.container,s.section].join(' ')}>
    <SectionTitle label={l('Au catalogue','In the catalogue')} title={l('Massages et jacuzzi','Massages and jacuzzi')}/>
    <div className={s.cardsThree}>
      <CatalogueCard icon="lotus" title={t('t/202')} body={l('Une pause au rythme d’un massage relaxant.','Slow down with a relaxing massage.')} href={href} action={l('Voir le catalogue','View catalogue')}/>
      <CatalogueCard icon="leaf" title={t('t/201')} body={l('Demandez les disponibilités à l’équipe.','Ask the team about availability.')} href={shellPath(locale,'massage')} action={l('Voir la prestation','View treatment')}/>
      <CatalogueCard icon="waves" title={t('t/420')} body={l('En solo, en duo ou entre amies.','On your own, as a pair or with friends.')} href={shellPath(locale,'jacuzzi')} action={l('Voir la prestation','View treatment')}/>
    </div>
    <Link href={href}>{l('Voir les 8 prestations','View all 8 treatments')}</Link>
  </section>;
}

function MusicChoices({locale}: {locale:Locale}) {
  const l=bilingual(locale);
  const t=translator(locale);
  return <section className={[s.container,s.section].join(' ')}>
    <SectionTitle title={l('Choisissez votre cours','Choose your lesson')}>{l('À la séance ou en forfait.','A single lesson or a package.')}</SectionTitle>
    <div className={s.cardsTwo}>
      <CatalogueCard icon="piano" title={t('t/637')} body={l('Découvrez les options de cours de piano.','Explore the piano lesson options.')} href={shellPath(locale,'piano')} action={l('Voir le parcours','View lesson options')}/>
      <CatalogueCard icon="mic" title={t('t/639')} body={l('Découvrez les options de cours de chant.','Explore the singing lesson options.')} href={shellPath(locale,'singing')} action={l('Voir le parcours','View lesson options')}/>
    </div>
  </section>;
}

function Gallery({locale,service}: {locale:Locale; service:'restaurant'|'beauty'}) {
  const l=bilingual(locale);
  const id=service+'-visual';
  return <section className={[s.container,s.gallery].join(' ')}>
    <Link href={'#'+id+'-static'} data-shell-dialog={id} aria-haspopup="dialog" icon="image">{l('Explorer le visuel d’ambiance','Explore the concept image')}</Link>
    <details id={id+'-static'} className={s.galleryFallback}><summary className="cp-label">{l('Voir le visuel sur la page','See the image on this page')}</summary>
      <Visual image={services[service].detail}/>
    </details>
    <dialog id={id} aria-labelledby={id+'-title'} className={s.lightbox}>
      <div className={s.lightboxBar}>
        <h2 id={id+'-title'} className="cp-heading-3">{l('Visuel d’ambiance','Concept image')}</h2>
        <button className="cp-label" type="button" data-dialog-close><Icon name="close" size={20}/>{l('Fermer','Close')}</button>
      </div>
      <Visual image={services[service].detail}/>
    </dialog>
  </section>;
}
