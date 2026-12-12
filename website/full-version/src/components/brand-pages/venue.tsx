import {Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {business} from '@/config/business';
import {translator,type Locale} from '@/i18n/locales';
import {bilingual} from './content';
import {ActionBand,Intro,RouteAction,SectionTitle} from './editorial';
import s from './brand.module.css';

export function Venue({locale}: {locale:Locale}) {
  const t=translator(locale);
  const l=bilingual(locale);
  const history=[
    [l('Un refuge urbain','An urban retreat'),l('L’idée vient d’une envie de réunir en un lieu le repos, les rencontres et les besoins du quotidien.','The idea was to bring rest, time together and everyday needs into one place.')],
    [l('Des activités réunies','Experiences brought together'),l('La table, la coiffure et les soins sont rejoints par le bien-être, l’hébergement et la musique.','Dining, hair and beauty sit alongside wellness, stays and music.')],
    [l('Le temps de se retrouver','Time to get together'),l('Une visite peut commencer par un rendez-vous et se prolonger autour d’une table.','A visit can start with an appointment and continue around a table.')],
  ];
  const values=[
    ['gem',l('Excellence et exigence','Care and high standards'),l('Porter la même attention à l’accueil, aux soins et au service à table.','Bring the same attention to the welcome, treatments and table service.')],
    ['leaf',l('Harmonie et sérénité','Harmony and calm'),l('Offrir du temps pour se ressourcer au cœur d’Abidjan.','Make time to recharge in the heart of Abidjan.')],
    ['heart',l('Proximité et sur-mesure','Personal attention'),l('Orienter chaque visite selon l’envie et le rendez-vous.','Guide each visit around the experience and appointment.')],
    ['sparkle',l('Polyvalence et créativité','Versatility and creativity'),l('Faire cohabiter plusieurs façons de passer du temps dans un lieu.','Bring different ways to spend time together in one place.')],
  ] as const;
  return <>
    <Intro label={l('Le lieu · ','The venue · ')+business.location} title={l('Un refuge urbain où chaque détail apaise.','An urban retreat with room to slow down.')}
      description={l('« Endroit de repos, de convivialité ; un lieu de rencontres, d’échanges, et un lieu de besoin au quotidien. »','“A place for rest and company, for meeting and sharing, and for everyday needs.”')}
      signature="Paradis" inverse>
      <Link href="#histoire" tone="footer" icon="chevron-down">{l('Découvrir l’histoire','Discover the story')}</Link>
    </Intro>
    <section id="histoire" className={[s.container,s.section].join(' ')}>
      <SectionTitle label={l('Notre histoire','Our story')} title={l('Un lieu né d’une envie simple : tout réunir, sans se presser.','A place born from a simple idea: bring it all together, with time to spare.')}/>
      <div className={s.story}>{history.map(([title,body],i)=><article data-reveal key={title}>
        <p className="cp-eyebrow" aria-hidden="true">{String(i+1).padStart(2,'0')}</p>
        <h3 className="cp-heading-2">{title}</h3><p className="cp-body">{body}</p>
      </article>)}</div>
    </section>
    <section className={[s.container,s.section].join(' ')}>
      <div data-reveal className={s.vision}>
        <Icon name="quote" size={34}/>
        <SectionTitle label={l('Notre vision','Our vision')} title={l('Faire d’un rendez-vous une parenthèse.','Turn an appointment into time for yourself.')}>
          {l('Un lieu où l’on vient prendre soin de soi, se ressourcer et s’inspirer.','A place to take care of yourself, recharge and find inspiration.')}
        </SectionTitle>
      </div>
    </section>
    <section className={[s.container,s.section].join(' ')}>
      <SectionTitle label={l('Nos valeurs','Our values')} title={l('Quatre façons de vous accueillir','Four ways we welcome you')}/>
      <div className={s.cardsTwo}>{values.map(([icon,title,body])=><details data-reveal key={title} className={s.valueCard}>
        <summary className="cp-heading-2"><Icon name={icon}/><span>{title}</span><Icon name="plus" size={18}/></summary>
        <p className="cp-body">{body}</p>
      </details>)}</div>
    </section>
    <section className={[s.container,s.section].join(' ')}>
      <SectionTitle label={l('Ce qui nous distingue','What sets us apart')} title={l('Pourquoi Le Coin Paradis','Why Le Coin Paradis')}/>
      <div className={s.story}>
        <article data-reveal><h3 className="cp-heading-2">{l('Plusieurs expériences à une même adresse','Several experiences at one address')}</h3><p className="cp-body">{l('Repas, rendez-vous beauté et moments de détente se préparent au même endroit.','Plan dining, beauty appointments and time to unwind in one place.')}</p></article>
        <article data-reveal><h3 className="cp-heading-2">{l('Un accueil à votre rythme','A welcome at your pace')}</h3><p className="cp-body">{l('Poussez la porte pour une prestation ou prolongez la visite selon vos envies.','Come for one service or make more of the visit as you wish.')}</p></article>
      </div>
    </section>
    <ActionBand title={l('Venez vivre le lieu','Experience the venue')} description={business.location} signature="Paradis">
      <RouteAction locale={locale} route="table" kind="secondary">{t('t/282')}</RouteAction>
      <RouteAction locale={locale} route="treatment" kind="outline">{t('t/057')}</RouteAction>
    </ActionBand>
  </>;
}
