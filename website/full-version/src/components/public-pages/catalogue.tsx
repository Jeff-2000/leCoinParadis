import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {SectionTitle,Visual} from '@/components/brand-pages/editorial';
import {art,bilingual,images} from '@/components/brand-pages/content';
import {catalogue,filterCatalogue,filterParams,firstValue,familyName,priceLabel,rateFrom,treatmentPath,unapproved,
  type CatalogueKind,type Search,type Treatment} from '@/content/catalogue';
import type {Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import b from '@/components/brand-pages/brand.module.css';
import s from './catalogue.module.css';

type CatalogueProps={locale:Locale; kind:CatalogueKind; search:Search};

export function Catalogue({locale,kind,search}:CatalogueProps) {
  const l=bilingual(locale);
  const items=filterCatalogue(kind,locale,search);
  const groups=[...new Set(catalogue(kind).map(item=>item.family))];
  const filtered=filterParams(search);
  const home=shellPath(locale,kind);
  const title=kind==='spa'?l('Massages et jacuzzi','Massage and jacuzzi'):l('Prestations beauté et coiffure','Beauty and hair treatments');
  return <main id="main-content" tabIndex={-1} className={b.page}>
    <section className={b.container+' '+s.top}>
      <p className="cp-eyebrow">{l('Au catalogue','The catalogue')}</p>
      <h1 className="cp-display-l">{title}</h1>
      <p className="cp-body">{kind==='spa'?l('Découvrez les soins et demandez une disponibilité.','Explore treatments and ask about availability.'):
        l('Choisissez votre soin, votre coupe ou votre mise en beauté.','Find a treatment, haircut or makeup service.')}</p>
    </section>
    <div className={b.container}>
      <nav className={s.families} aria-label={l('Familles de prestations','Treatment families')}>
        {groups.filter(family=>items.some(item=>item.family===family)).map(family=>
          <Link key={family} href={'#'+family} icon={null}>{familyName(family,locale)}</Link>)}
      </nav>
      <div className={s.bar}>
        <Link href="#catalogue-filters" data-shell-dialog="catalogue-sheet" className={s.filterTrigger} icon="sliders">{l('Filtres et tri','Filters and sorting')}</Link>
        <p className="cp-small" role="status">{items.length} {items.length===1?l('prestation','treatment'):l('prestations','treatments')}</p>
      </div>
      <div id="catalogue-filters" className={s.filters}>
        <CatalogueFilter id="filters" home={home} locale={locale} groups={groups} search={search}/>
      </div>
      <dialog id="catalogue-sheet" className={s.drawer} aria-label={l('Filtres et tri','Filters and sorting')}>
        <div className={s.drawerBody}>
          <div className={s.bar}><h2 className="cp-heading-2">{l('Filtres et tri','Filters and sorting')}</h2><Close locale={locale}/></div>
          <CatalogueFilter id="sheet" home={home} locale={locale} groups={groups} search={search}/>
        </div>
      </dialog>
      {items.length===0?<section className={s.empty}>
        <Icon name="search" size={32}/>
        <h2 className="cp-heading-2">{l('Aucun résultat','No results')}</h2>
        <p className="cp-body">{l('Essayez un autre nom ou élargissez les filtres.','Try another name or adjust the filters.')}</p>
        <ActionLink href={home}>{l('Effacer les filtres','Clear filters')}</ActionLink>
      </section>:
        groups.map(family=>{
          const selected=items.filter(item=>item.family===family);
          if(!selected.length)return null;
          return <section id={family} key={family} className={s.group} aria-labelledby={family+'-title'}>
            <h2 id={family+'-title'} className="cp-heading-2">{familyName(family,locale)}</h2>
            <div className={s.cards}>{selected.map(item=>{
              const rate=rateFrom(item);
              const detailId='catalogue-'+item.slug;
              return <article className={s.card} key={item.slug}>
                <Link href={treatmentPath(locale,kind,item.slug)+filtered} data-shell-dialog={detailId}>
                  {item[locale]}
                </Link>
                {item.duration!==null && <p className="cp-small">{item.duration} min</p>}
                {rate!==null && <p className="cp-body-strong">{item.variants.length?l('Dès ','From '):''}{priceLabel(rate,locale)}
                  <span className={s.rateNote+' cp-small'}>{unapproved(locale)}</span></p>}
                {rate===null && <p className="cp-small">{l('Sur devis','By quotation')}</p>}
                <dialog id={detailId} className={s.drawer} aria-label={item[locale]}>
                  <div className={s.drawerBody}>
                    <div className={s.bar}><p className="cp-eyebrow">{familyName(family,locale)}</p><Close locale={locale}/></div>
                    <TreatmentContent locale={locale} item={item} kind={kind} heading="h2"/>
                  </div>
                </dialog>
              </article>;
            })}</div>
          </section>;
        })}
    </div>
  </main>;
}

function CatalogueFilter({id,locale,groups,search,home}:{
  id:string; locale:Locale; groups:string[]; search:Search; home:string;
}) {
  const l=bilingual(locale);
  const family=firstValue(search,'family');
  return <form action={home} className={s.form}>
    <label htmlFor={id+'-q'}>{l('Rechercher','Search')}
      <input id={id+'-q'} name="q" type="search" defaultValue={firstValue(search,'q')} maxLength={80}/>
    </label>
    <label>{l('Famille','Family')}
      <select name="family" defaultValue={family}>
        <option value="">{l('Toutes les familles','All families')}</option>
        {family.includes(',')&&<option value={family}>{family.split(',').filter(id=>groups.includes(id))
          .map(id=>familyName(id,locale)).join(' · ')}</option>}
        {groups.map(family=><option value={family} key={family}>{familyName(family,locale)}</option>)}
      </select>
    </label>
    <label>{l('Prix maximal (FCFA)','Maximum price (FCFA)')}
      <input name="max" type="number" min="0" defaultValue={firstValue(search,'max')}/>
    </label>
    <label>{l('Durée maximale (min)','Maximum duration (min)')}
      <input name="minutes" type="number" min="0" defaultValue={firstValue(search,'minutes')}/>
    </label>
    <label>{l('Trier par','Sort by')}
      <select name="sort" defaultValue={firstValue(search,'sort')}>
        <option value="">{l('Nom','Name')}</option>
        <option value="price">{l('Prix croissant','Price low to high')}</option>
        <option value="duration">{l('Durée croissante','Shortest duration')}</option>
      </select>
    </label>
    <div className={s.actions}>
      <button className={s.primary+' cp-label'} type="submit">{l('Appliquer','Apply')}</button>
      <Link href={home} icon={null}>{l('Réinitialiser','Reset')}</Link>
    </div>
  </form>;
}

function Close({locale}:{locale:Locale}) {
  return <button type="button" className={s.close+' cp-label'} data-dialog-close>
    <Icon name="close" size={18}/>{locale==='fr'?'Fermer':'Close'}
  </button>;
}

const lengthLabels={
  C:{fr:'Courts',en:'Short'},
  M:{fr:'Mi-longs',en:'Medium'},
  L:{fr:'Longs',en:'Long'},
} as const;

function TreatmentContent({locale,item,kind,heading:Heading}:{
  locale:Locale; item:Treatment; kind:CatalogueKind; heading:'h1'|'h2';
}) {
  const l=bilingual(locale);
  const rate=rateFrom(item);
  const quote=rate===null || item.fr.includes('(sur devis)');
  const destination=kind==='spa'?'enquiry':quote?'quote':'treatmentRequest';
  const label=kind==='spa'?l('Demander une disponibilité','Ask about availability'):
    quote?l('Demander un devis','Request a quote'):l('Choisir ce soin','Choose this treatment');
  return <div className={s.detail}>
    <Visual image={kind==='spa'?art.wellness:item.family==='makeup'?images.beauty:art.salon}/>
    <Heading className="cp-heading-1">{item[locale]}</Heading>
    {item.duration!==null && <p className="cp-body">{l('Durée','Duration')} · {item.duration} min</p>}
    {rate!==null && <p className="cp-body-strong">{item.variants.length?l('Dès ','From '):''}{priceLabel(rate,locale)}
      <span className={s.rateNote+' cp-small'}>{unapproved(locale)}</span></p>}
    {item.variants.length?<form action={shellPath(locale,destination)} className={s.detail}>
      <input type="hidden" name="treatment" value={item.slug}/>
      <fieldset className={s.variants}>
        <legend className="cp-label">{l('Longueur','Hair length')}</legend>
        {item.variants.map((choice,i)=>
          <label key={choice.length??'pending'}>
            <input type="radio" name="length" value={choice.length??'pending'} defaultChecked={i===0}/>
            <span>{choice.length?lengthLabels[choice.length as keyof typeof lengthLabels][locale]:l('Longueur à confirmer','Length to be confirmed')}</span>
            <span className="cp-small">{choice.price===null?l('Sur devis','By quotation'):priceLabel(choice.price,locale)+' · '+unapproved(locale)}</span>
          </label>)}
      </fieldset>
      <button className={s.primary+' cp-label'} type="submit">{label}</button>
    </form>:<ActionLink href={shellPath(locale,destination)+'?treatment='+item.slug}>{label}</ActionLink>}
  </div>;
}

export function TreatmentPage({locale,item,kind,search}:{locale:Locale;item:Treatment;kind:CatalogueKind;search:Search}) {
  const l=bilingual(locale);
  return <main className={b.page} id="main-content" tabIndex={-1}>
    <section className={b.container+' '+s.top}>
      <Link href={shellPath(locale,kind)+filterParams(search)+'#'+item.family} icon="arrow-left">{l('Retour aux prestations','Back to treatments')}</Link>
      <SectionTitle title={familyName(item.family,locale)}/>
      <TreatmentContent locale={locale} item={item} kind={kind} heading="h1"/>
    </section>
  </main>;
}
