import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {business} from '@/config/business';
import {visibleTeam} from '@/config/team';
import {approvedConceptVideo} from '@/config/concept-video';
import {translator,type Locale} from '@/i18n/locales';
import {art,bilingual,images} from './content';
import {ActionBand,Intro,RouteAction,SectionTitle,Visual} from './editorial';
import s from './brand.module.css';
import v from './venue.module.css';

export function Venue({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const team=visibleTeam(process.env.CP_PUBLIC_REVIEW==='1');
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
    ...(team.length ? [['fondateurs',l('Les fondateurs','The founders')]] : []),
    ['galerie',l('La galerie','The gallery')],
    ['visite',l('Votre visite','Your visit')],
  ];
  return <>
    <script src="/venue.js" defer/>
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
    <nav className={v.rail} aria-label={l('Chapitres du lieu','Venue chapters')} data-chapter-rail>
      <div className={s.container}>{rail.map(([id,label],i)=>
        <Link key={id} href={'#'+id} icon={null} aria-current={i===0?'location':undefined} suppressHydrationWarning>{label}</Link>)}</div>
    </nav>
    <section id="video" className={s.container+' '+s.section}>
      <SectionTitle label={l('Le concept en vidéo','The concept on film')} title={l('Comprendre le lieu','Get to know the venue')}/>
      <div className={v.video} data-reveal>
        {media ? <>
          <video controls playsInline preload="none" poster="/editorial/home.webp" src={media.file}>
            <track kind="captions" src={media.captions.fr} srcLang="fr" label="Français" default={locale==='fr'}/>
            <track kind="captions" src={media.captions.en} srcLang="en" label="English" default={locale==='en'}/>
          </video>
          <p className="cp-small">Visuel généré / Generated visual</p>
          <details><summary>{l('Transcription','Transcript')}</summary><p>{media.transcript[locale]}</p></details>
        </> : <>
          <Visual image={images.hero}/>
          <div className={v.videoNote}><Icon name="image"/><span className="cp-body-strong">{l('Vidéo en préparation','Video in preparation')}</span></div>
        </>}
      </div>
    </section>
    <section id="histoire" className={s.container+' '+s.section} data-story suppressHydrationWarning>
      <div className={v.storyHeader}>
        <SectionTitle label={l('Paradis · Le récit en cinq chapitres','Paradis · The story in five chapters')} title={l('Une maison qui se raconte','The story of a house')}/>
        <p className={v.storyWord+' cp-display-l'} aria-hidden="true">{[...l('Histoire','Story')].map((letter,i,letters)=>
          <span key={i} data-story-letter={Math.floor(i*history.length/letters.length)+1} suppressHydrationWarning>{letter}</span>)}</p>
      </div>
      <div className={v.storyLayout}>
        <Visual image={art.dining} className={v.storyStill}/>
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
    <section id="valeurs" className={s.container+' '+s.section}>
      <SectionTitle label={l('Nos valeurs','Our values')} title={l('Quatre façons de vous accueillir','Four ways we welcome you')}/>
      <div className={v.values}>{values.map(([icon,title,body],i)=><details className={v.flip} key={title} data-reveal data-cursor={l('Retourner la carte','Turn the card')} data-cursor-back={l('Revenir au recto','Back to front')}>
        <summary><span className={v.front}>
          <span className={v.marker}><span className="cp-heading-3">0{i+1}</span><Icon name={icon}/></span>
          <span className="cp-heading-2">{title}</span>
          <span className="cp-label"><Icon name="flip" size={18}/> {l('Retourner la carte','Turn the card')}</span>
        </span></summary>
        <div className={v.back}>
          <div className={v.marker} aria-hidden="true"><span className="cp-heading-3">0{i+1}</span><Icon name={icon}/></div>
          <div><p className="cp-heading-3">{title}</p><p className="cp-body">{body}</p></div>
          <span className="cp-label" aria-hidden="true"><Icon name="flip" size={18}/> {l('Retour au recto','Back to front')}</span>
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
    {team.length>0 && <section id="fondateurs" className={s.container+' '+s.section}>
      <SectionTitle title={l('Les fondateurs','The founders')}/>
      <div className={s.cardsTwo}>{team.map(person=><article className={v.team} key={person.name} data-reveal>
        {person.portrait ? <div className={v.portrait}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={person.portrait} alt={person.name} loading="lazy"/>
        </div> : <div className={v.monogram} aria-hidden="true"><span className="cp-display-xl">CP</span></div>}
        <h3 className="cp-heading-2">{person.name}</h3>
        <p className="cp-label">{person.role[locale]}</p>
        {person.biography && <p className="cp-body">{person.biography[locale]}</p>}
        {!person.consent && <p className={v.confirm+' cp-small'}>À confirmer par le client / To be confirmed by the client</p>}
      </article>)}</div>
    </section>}
    <VenueGallery locale={locale}/>
    <div id="visite"><ActionBand title={l('Venez vivre le lieu','Experience the venue')} description={business.location}>
      <RouteAction locale={locale} route="table" kind="secondary">{t('t/282')}</RouteAction>
      <RouteAction locale={locale} route="treatment" kind="outline">{t('t/057')}</RouteAction>
    </ActionBand></div>
  </>;
}

const gallery=[images.hero,images.restaurant];
function VenueGallery({locale}:{locale:Locale}) {
  const l=bilingual(locale);
  const title=(i:number)=>l('Visuel d’ambiance ','Concept image ')+(i+1);
  return <section id="galerie" className={s.container+' '+s.section}>
    <SectionTitle label={l('Galerie','Gallery')} title={l('Le lieu en images','A visual introduction')}/>
    <div className={v.gallery}>{gallery.map((image,i)=><div key={image.name} data-reveal>
      <a href={'/editorial/'+image.name+'.webp'} data-shell-dialog={'venue-image-'+i} aria-haspopup="dialog" data-cursor={l('Agrandir','Enlarge')} aria-label={title(i)+' · Visuel généré / Generated visual'}>
        <Visual image={image} position={i===0?'center 55%':'center'}/>
        <span className={v.galleryAction} aria-hidden="true"><Icon name="image"/></span>
      </a>
      <dialog className={s.lightbox} id={'venue-image-'+i} aria-label={title(i)} data-venue-image>
        <div className={s.lightboxBar}><h3 className="cp-heading-3">{title(i)}</h3>
          <button className="cp-label" type="button" data-dialog-close>{l('Fermer','Close')}</button>
        </div>
        <Visual image={image}/>
        <div className={s.actions}>
          <Link href={'/editorial/'+gallery.at(i-1)!.name+'.webp'}
            data-gallery-target={'venue-image-'+((i+gallery.length-1)%gallery.length)} data-previous icon="chevron-left">{l('Précédent','Previous')}</Link>
          <Link href={'/editorial/'+(gallery[i+1]??gallery[0]!).name+'.webp'}
            data-gallery-target={'venue-image-'+((i+1)%gallery.length)} icon="chevron-right">{l('Suivant','Next')}</Link>
        </div>
      </dialog>
    </div>)}</div>
  </section>;
}
