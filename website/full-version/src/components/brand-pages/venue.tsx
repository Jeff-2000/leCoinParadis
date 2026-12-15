import {existsSync} from 'node:fs';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {VenueVisitMap} from './VenueVisitMap';
import {business} from '@/config/business';
import {visibleTeam} from '@/config/team';
import {approvedConceptVideo} from '@/config/concept-video';
import {translator,type Locale} from '@/i18n/locales';
import {art,bilingual,images} from './content';
import {Intro,RouteAction,SectionTitle,Visual} from './editorial';
import s from './brand.module.css';
import v from './venue.module.css';

export function Venue({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const localMedia=process.env.CP_PUBLIC_REVIEW==='1'||process.env.CP_REVIEW_DEV==='1';
  const demoFilm=localMedia&&existsSync('public/videos/demo.mp4');
  const demoPortrait=localMedia&&existsSync('public/images/people/1.png');
  const team=visibleTeam(false);
  const media=approvedConceptVideo();
  const history=[
    [l('Le refuge','The retreat'),l('Le Coin Paradis réunit le repos, les rencontres et les besoins du quotidien.','Le Coin Paradis brings rest, company and everyday needs together.')],
    [l('L’histoire','The story'),l('Un espace résidentiel a été réaménagé à Abidjan pour réunir plusieurs activités sous un même toit.','A residential space in Abidjan was adapted to bring several experiences under one roof.')],
    [l('La vision','The vision'),l('Faire d’un rendez-vous un temps pour soi.','Make time for yourself, even when you are here for an appointment.')],
    [l('Les univers','The experiences'),l('À la table et aux soins s’ajoutent le bien-être, l’hébergement et les cours de piano et de chant.','Dining and beauty sit alongside wellness, stays, piano and singing lessons.')],
    [l('Les valeurs','The values'),l('Exigence, sérénité, proximité et créativité guident l’accueil du lieu.','Care, calm, personal attention and creativity shape the welcome.')],
  ];
  const values=[
    ['gem',l('Excellence et exigence','Care and high standards'),l('Porter la même attention à l’accueil, aux soins et au service à table.','Bring the same attention to the welcome, treatments and table service.')],
    ['leaf',l('Harmonie et sérénité','Harmony and calm'),l('Offrir du temps pour se ressourcer au cœur d’Abidjan.','Make time to recharge in the heart of Abidjan.')],
    ['heart',l('Proximité et sur-mesure','Personal attention'),l('Orienter chaque visite selon l’envie et le rendez-vous.','Guide each visit around the experience and appointment.')],
    ['sparkle',l('Polyvalence et créativité','Versatility and creativity'),l('Faire cohabiter plusieurs façons de passer du temps dans un lieu.','Bring different ways to spend time together in one place.')],
  ] as const;
  const rail=[
    ['video',l('Le concept','The concept')],
    ['histoire',l('L’histoire','The story')],
    ['vision',l('La vision','The vision')],
    ['valeurs',l('Les valeurs','The values')],
    ['pourquoi',l('Pourquoi ici','Why here')],
    ['fondateurs',l('L’équipe','The team')],
    ['confiance',l('Ils nous font confiance','They trust us')],
    ['galerie',l('La galerie','The gallery')],
    ['visite',l('Votre visite','Your visit')],
  ];
  return <>
    <script src="/venue.js" defer/>
    <script src="/venue-map.js" defer/>
    <Intro label={l('Le lieu · ','The venue · ')+business.location} title={l('Un refuge urbain où chaque détail apaise.','An urban retreat with room to slow down.')}
      description={l('Un lieu de repos, de convivialité, de rencontres et d’échanges.','A place for rest, good company and time together.')}
      signature="Paradis" inverse copyClassName={v.heroCopy} aside={
        <nav className={v.heroChapters} aria-label={l('Les cinq chapitres de l’histoire','The five story chapters')}>
          <p className="cp-eyebrow">{l('Le récit en cinq chapitres','The story in five chapters')}</p>
          <ol>{history.map(([title],i)=><li key={title}>
            <a href={'#chapitre-'+(i+1)} className="cp-label">
              <span aria-hidden="true">0{i+1}</span>{title}<Icon name="arrow-right" size={16}/>
            </a>
          </li>)}</ol>
        </nav>
      }>
      <ActionLink href="#video" kind="secondary">{l('Découvrir le concept','Discover the concept')}</ActionLink>
      <ActionLink href="#histoire" kind="outline">{l('Lire notre histoire','Read our story')}</ActionLink>
    </Intro>
    <div className={v.editorial}>
    <nav className={v.rail} aria-label={l('Chapitres du lieu','Venue chapters')} data-chapter-rail>
      <div className={v.railInner}>
        <span className={v.dial} aria-hidden="true"><span data-venue-hand suppressHydrationWarning/></span>
        <p className="cp-eyebrow">{l('Au fil de la visite','Along the visit')}</p>
        <ol>{rail.map(([id,label],i)=><li key={id}>
          <a href={'#'+id} className="cp-label" aria-current={i===0?'location':undefined} suppressHydrationWarning>
            <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{label}
          </a>
        </li>)}</ol>
      </div>
    </nav>
    <div className={v.sections}>
    <section id="video" className={s.container+' '+s.section+' '+v.film}>
      <div className={v.filmCopy}>
        <SectionTitle label={l('Le concept en vidéo','The concept on film')} title={l('Quelques instants au Coin Paradis','A moment at Le Coin Paradis')}/>
        <p className="cp-body">{l('Une rencontre entre la table, les soins et le plaisir de prendre son temps.','A meeting of food, care and the pleasure of taking your time.')}</p>
        <p className={'cp-label '+v.filmLabel}><Icon name="play" size={16}/>{demoFilm?
          l('Extrait de démonstration','Demo excerpt'):l('Carnet du lieu','The venue journal')}</p>
      </div>
      <div className={v.video}>
        {media || demoFilm ? <>
          <video controls playsInline preload="none" poster="/editorial/home-480.webp"
            aria-label={l('Film du Coin Paradis','Le Coin Paradis film')} src={media?.file??'/videos/demo.mp4'}>
            {media&&<>
              <track kind="captions" src={media.captions.fr} srcLang="fr" label="Français" default={locale==='fr'}/>
              <track kind="captions" src={media.captions.en} srcLang="en" label="English" default={locale==='en'}/>
            </>}
          </video>
          {media&&<details><summary>{l('Transcription','Transcript')}</summary><p>{media.transcript[locale]}</p></details>}
        </>:<Visual image={images.hero} caption={false}/>}
      </div>
    </section>
    <section id="histoire" className={s.container+' '+s.section} data-story suppressHydrationWarning>
      <div className={v.storyHeader}>
        <SectionTitle label={l('Paradis · Le récit en cinq chapitres','Paradis · The story in five chapters')} title={l('Une maison qui se raconte','The story of a house')}/>
        <p className={v.storyWord+' cp-display-l'} aria-hidden="true">{[...l('Histoire','Story')].map((letter,i,letters)=>
          <span key={i} data-story-letter={Math.floor(i*history.length/letters.length)+1} suppressHydrationWarning>{letter}</span>)}</p>
      </div>
      <div className={v.storyLayout}>
        <div className={v.storyStill} data-story-still>
          <div className={v.cube} data-story-cube>
            {[art.dining,images.hero,art.wellness,images.beauty,art.music].map((image,i)=>
              <div className={v.cubeFace} key={image.name} data-story-face hidden={i!==0} suppressHydrationWarning>
                <Visual image={image} caption={false}/>
              </div>)}
          </div>
          <p className={'cp-small '+v.stillCaption}>{l('Carnet d’ambiances illustrées','Illustrated mood journal')}</p>
        </div>
        <ol className={v.chapters}>{history.map(([title,body],i)=><li data-story-step key={title} className={v.chapter} suppressHydrationWarning>
          <p className={'cp-eyebrow '+v.chapterNumber}>{l('Chapitre','Chapter')} {String(i+1).padStart(2,'0')}</p>
          <h3 id={'chapitre-'+(i+1)} className="cp-heading-2">{title}</h3><p className="cp-body">{body}</p>
        </li>)}</ol>
      </div>
    </section>
    <section id="vision" className={s.section+' '+v.visionBand}>
      <div className={s.container+' '+v.visionInner}>
        <p aria-hidden="true" className={v.visionWord+' cp-display-xl'}>Vision</p>
        <SectionTitle label={l('Notre vision','Our vision')} title={l('Faire d’un rendez-vous une parenthèse','Turn an appointment into time for yourself')}>
          {l('Un lieu où l’on vient prendre soin de soi, se ressourcer et s’inspirer.','A place to take care of yourself, recharge and find inspiration.')}
        </SectionTitle>
      </div>
    </section>
    <section id="valeurs" suppressHydrationWarning className={s.container+' '+s.section}>
      <SectionTitle label={l('Nos valeurs','Our values')} title={l('Quatre façons de vous accueillir','Four ways we welcome you')}/>
      <div className={v.values}>{values.map(([icon,title,body],i)=><details className={v.flip} key={title} data-reveal data-cursor={l('Retourner la carte','Turn the card')} data-cursor-back={l('Revenir au recto','Back to front')}>
        <summary><span className={v.front}>
          <span className={v.cardMark}><Icon name={icon} size={144}/></span>
          <span className={v.marker}><span className="cp-heading-3">0{i+1}</span><Icon name={icon}/></span>
          <span className="cp-heading-2">{title}</span>
          <span className="cp-label"><Icon name="flip" size={18}/> {l('Retourner la carte','Turn the card')}</span>
        </span></summary>
        <div className={v.back}>
          <div className={v.cardMark}><Icon name={icon} size={144}/></div>
          <div className={v.marker} aria-hidden="true"><span className="cp-heading-3">0{i+1}</span><Icon name={icon}/></div>
          <div><p className="cp-heading-3">{title}</p><p className="cp-body">{body}</p></div>
          <button type="button" className="cp-label" data-value-return><Icon name="flip" size={18}/> {l('Retour au recto','Back to front')}</button>
        </div>
      </details>)}</div>
    </section>
    <section id="pourquoi" className={s.container+' '+s.section}>
      <SectionTitle label={l('Ce qui nous distingue','What sets us apart')} title={l('Pourquoi Le Coin Paradis','Why Le Coin Paradis')}>
        {l('Plusieurs expériences à une même adresse.','Several experiences at one address.')}
      </SectionTitle>
      <div className={s.story}>
        <article data-reveal><h3 className="cp-heading-2">{l('L’accueil à votre rythme','A welcome at your pace')}</h3>
          <p className="cp-body">{l('Une visite peut commencer par un rendez-vous et se prolonger autour d’une table.','A visit can start with an appointment and continue around a table.')}</p></article>
        <article data-reveal><h3 className="cp-heading-2">{l('Des activités complémentaires','Experiences that complement each other')}</h3>
          <p className="cp-body">{l('La table, le salon, la détente, l’hébergement et la musique se découvrent au même endroit.','Dining, beauty, relaxation, stays and music are all in one place.')}</p></article>
      </div>
    </section>
    <section id="fondateurs" className={s.container+' '+s.section}>
      <SectionTitle label={l('Visages du lieu','The people behind the place')} title={l('L’équipe','The team')}/>
      <div className={v.teamGrid}>{[0,1].map(i=>{
        const person=team[i];
        const portrait=person?.portrait??(i===1&&demoPortrait?'/images/people/1.png':null);
        return <article className={v.team} key={i}>
          <div className={v.portrait}>
            {portrait ?
              // eslint-disable-next-line @next/next/no-img-element
              <img src={portrait} alt={person?.name??l('Portrait de démonstration','Demo portrait')} loading="lazy"/> :
              <Icon name="users" size={96}/>
            }
          </div>
          <div className={v.teamCopy}>
            <p className="cp-eyebrow">{i===0?l('01 · Direction','01 · Leadership'):l('02 · Accueil','02 · Guest experience')}</p>
            <h3 className="cp-heading-2">{person?.name??(i===0?l('Direction du lieu','Venue management'):l('Équipe d’accueil','Guest experience team'))}</h3>
            <p className="cp-body">{person?.biography?.[locale]??(i===0?
              l('Une vision commune pour les différents univers du lieu.','A shared vision for the distinct experiences under one roof.') :
              l('Un point de contact pour préparer votre visite.','A point of contact for planning your visit.'))}</p>
            {i===1&&demoPortrait&&!person?.portrait&&<p className="cp-small">{l('Portrait de démonstration','Demo portrait')}</p>}
          </div>
        </article>;
      })}</div>
    </section>
    <VenuePartners locale={locale}/>
    <VenueGallery locale={locale}/>
    <section id="visite" className={v.visitBand}>
      <div className={s.container+' '+v.visitGrid}>
        <div className={v.visitCopy}>
          <p className="cp-eyebrow">{l('Riviera Bonoumin','Riviera Bonoumin')}</p>
          <h2 className="cp-display-l">{l('Venez vivre le lieu','Experience the venue')}</h2>
          <p className="cp-body">{business.location}</p>
          <div className={s.actions}>
            <RouteAction locale={locale} route="table" kind="secondary">{t('t/282')}</RouteAction>
            <RouteAction locale={locale} route="treatment" kind="outline">{t('t/057')}</RouteAction>
          </div>
        </div>
        <VenueVisitMap locale={locale}/>
      </div>
    </section>
    </div>
    </div>
  </>;
}

const partners=[['sun','Solécume'],['gem','Atelier Nacre'],['leaf','Maison Sève'],['star','Orée Studio'],['waves','Rive & Rythme']] as const;
function VenuePartners({locale}:{locale:Locale}) {
  const l=bilingual(locale);
  return <section id="confiance" className={s.container+' '+s.section+' '+v.partners} data-partners suppressHydrationWarning>
    <SectionTitle label={l('Le cercle du lieu','The venue circle')} title={l('Ils nous font confiance','They trust us')}>
      {l('Maquette de présentation avec des marques fictives.','Layout preview with fictional brands.')}
    </SectionTitle>
    <button className={'cp-label '+v.pause} type="button" data-partner-pause hidden suppressHydrationWarning
      aria-label={l('Suspendre le défilement des logos','Pause logo motion')} aria-pressed={false}>
      <Icon name="play" size={16}/>{l('Suspendre le défilement','Pause motion')}
    </button>
    <div className={v.partnerWindow} data-partner-window>
      <div className={v.partnerTrack} data-partner-track suppressHydrationWarning>
        {[false,true].map(duplicate=><ul key={String(duplicate)} aria-hidden={duplicate||undefined}>
          {partners.map(([icon,name])=><li key={name} data-partner-mark suppressHydrationWarning><Icon name={icon} size={30}/><span className="cp-heading-3">{name}</span></li>)}
        </ul>)}
      </div>
    </div>
  </section>;
}

const gallery=[images.hero,images.restaurant,art.salon,art.wellness,art.music];
function VenueGallery({locale}:{locale:Locale}) {
  const l=bilingual(locale);
  const title=(i:number)=>l('Visuel d’ambiance ','Concept image ')+(i+1);
  return <section id="galerie" className={s.container+' '+s.section+' '+v.coverflow} data-coverflow suppressHydrationWarning>
    <div className={v.galleryStage}>
    <SectionTitle label={l('Galerie','Gallery')} title={l('Le lieu en images','A visual introduction')}>
      {l('Une interprétation illustrée des ambiances du lieu.','An illustrated interpretation of the venue’s atmosphere.')}
    </SectionTitle>
    <div className={v.gallery} data-gallery-scroll>{gallery.map((image,i)=><div key={image.name} data-gallery-slide suppressHydrationWarning>
      <a href={'/editorial/'+image.name+'.webp'} data-shell-dialog={'venue-image-'+i} aria-haspopup="dialog" data-cursor={l('Agrandir','Enlarge')} aria-label={title(i)}>
        <Visual image={image} position={i===0?'center 55%':'center'} caption={false}/>
        <span className={v.galleryAction} aria-hidden="true"><Icon name="image"/></span>
      </a>
      <dialog className={s.lightbox} id={'venue-image-'+i} aria-label={title(i)} data-venue-image>
        <div className={s.lightboxBar}><h3 className="cp-heading-3">{title(i)}</h3>
          <button className="cp-label" type="button" data-dialog-close>{l('Fermer','Close')}</button>
        </div>
        <Visual image={image} caption={false}/>
        <div className={s.actions}>
          <Link href={'/editorial/'+gallery.at(i-1)!.name+'.webp'}
            data-gallery-target={'venue-image-'+((i+gallery.length-1)%gallery.length)} data-previous icon="chevron-left">{l('Précédent','Previous')}</Link>
          <Link href={'/editorial/'+(gallery[i+1]??gallery[0]!).name+'.webp'}
            data-gallery-target={'venue-image-'+((i+1)%gallery.length)} icon="chevron-right">{l('Suivant','Next')}</Link>
        </div>
      </dialog>
    </div>)}</div>
    <nav className={v.galleryControls} aria-label={l('Parcourir les images','Browse images')} data-gallery-controls hidden suppressHydrationWarning>
      {gallery.map((image,i)=><button type="button" key={image.name} data-gallery-index={i} aria-label={String(i+1).padStart(2,'0')+' · '+title(i)}
        aria-pressed={i===0} suppressHydrationWarning><span>{String(i+1).padStart(2,'0')}</span></button>)}
    </nav>
    </div>
  </section>;
}
