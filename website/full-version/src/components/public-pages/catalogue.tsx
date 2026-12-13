import {beautyOptions,isCustomBeauty} from '@/content/beauty-booking';
import {ActionLink,Link} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {SectionTitle,Visual} from '@/components/brand-pages/editorial';
import {bilingual,images} from '@/components/brand-pages/content';
import {Signature} from '@/components/brand-pages/Signature';
import {catalogue,catalogueQueryKeys,filterCatalogue,filterParams,firstValue,familyAudience,familyName,priceLabel,rateFrom,treatmentPath,unapproved,
  type CatalogueKind,type Search,type Treatment} from '@/content/catalogue';
import type {Locale} from '@/i18n/locales';
import {shellPath} from '@/i18n/shell-routes';
import b from '@/components/brand-pages/brand.module.css';
import s from './catalogue.module.css';

type CatalogueProps={locale:Locale; kind:CatalogueKind; search:Search};

export function Catalogue({locale,kind,search}:CatalogueProps) {
  const l=bilingual(locale);
  const items=filterCatalogue(kind,locale,search);
  const source=catalogue(kind);
  const wellness=kind==='spa';
  const audience=firstValue(search,'audience');
  const groups=wellness?['massage','jacuzzi']:[...new Set(source.map(item=>item.family))];
  const visibleGroups=audience&&!wellness?groups.filter(family=>familyAudience(family)===audience):groups;
  const filtered=filterParams(search);
  const home=shellPath(locale,kind);
  const title=wellness?l('Massages et jacuzzi','Massage and jacuzzi'):l('Les prestations','Treatments');
  const intro=wellness?l('Découvrez les durées et demandez une disponibilité.','Compare treatment lengths and ask about availability.'):
    l('Retrouvez les soins, coupes et mises en beauté. Les variantes de longueur sont regroupées.','Explore treatments, haircuts and makeup. Hair-length options are grouped by treatment.');
  const active=firstValue(search,'family');
  const eligible=filterCatalogue(kind,locale,{...search,family:undefined});
  const filterLink=(family:string)=>home+filterParams({...search,family});
  return <main id="main-content" tabIndex={-1} className={b.page} data-catalogue={kind}>
    <section className={b.container+' '+s.top}>
      <nav className={s.breadcrumb} aria-label={l('Fil d’Ariane','Breadcrumb')}>
        <Link href={shellPath(locale,'experiences')} icon={null}>{l('Univers','Experiences')}</Link>
        <span aria-hidden="true">/</span>
        <Link href={shellPath(locale,wellness?'wellness':'beauty')} icon={null}>{wellness?l('Bien-être','Wellness'):l('Esthétique et coiffure','Beauty and hair')}</Link>
        <span aria-hidden="true">/</span><span className="cp-label" aria-current="page">{l('Prestations','Treatments')}</span>
      </nav>
      <div className={s.heading}>
        <div><h1 className="cp-display-l">{title}</h1><p className="cp-body">{intro}</p></div>
        {!wellness&&<Signature word={l('Éclat','Glow')} kind="hero"/>}
      </div>
    </section>
    <div className={b.container+' '+s.catalogue}>
      <div id="catalogue-filters" className={s.filters}>
        <CatalogueFilter id="filters" home={home} locale={locale} groups={groups} search={search}/>
      </div>
      <dialog id="catalogue-sheet" className={s.drawer} aria-label={l('Filtres et tri','Filters and sorting')}>
        <div className={s.drawerBody}>
          <div className={s.bar}><h2 className="cp-heading-2">{l('Filtres et tri','Filters and sorting')}</h2><Close locale={locale}/></div>
          <CatalogueFilter id="sheet" home={home} locale={locale} groups={groups} search={search}/>
        </div>
      </dialog>
      <div className={s.results}>
        {!wellness&&<form action={home} className={s.compactSearch} role="search" aria-label={l('Rechercher une prestation','Find a treatment')}>
          {catalogueQueryKeys.filter(key=>key!=='q'&&firstValue(search,key)).map(key=>
            <input key={key} type="hidden" name={key} value={firstValue(search,key)}/>)}
          <input name="q" type="search" aria-label={l('Rechercher','Search')} placeholder={l('Rechercher une prestation','Find a treatment')} defaultValue={firstValue(search,'q')} maxLength={80}/>
          <button type="submit" className={s.close} aria-label={l('Lancer la recherche','Run search')}><Icon name="search"/></button>
        </form>}
        {!wellness&&<nav className={s.audiences} aria-label={l('Catégories de prestations','Treatment categories')}>
          {[
            ['',l('Toutes','All')],
            ['women',l('Femmes','Women')],
            ['men',l('Hommes','Men')],
            ['beauty',l('Beauté','Beauty')],
          ].map(([key,label])=><Link key={key} href={home+filterParams({...search,audience:key,family:undefined})} icon={null}
            aria-current={key===audience?'true':undefined}>{label}</Link>)}
        </nav>}
        <nav className={s.families} aria-label={l('Familles de prestations','Treatment families')}>
          <Link href={filterLink('')} icon={null} aria-current={!active?'true':undefined}>{l('Tout','All')} · {eligible.length}</Link>
          {visibleGroups.map(family=><Link key={family} href={filterLink(family)} icon={null} aria-current={active===family?'true':undefined}>
            {familyName(family,locale)} · {eligible.filter(item=>item.family===family).length}
          </Link>)}
        </nav>
        <div className={s.bar}>
          <p className="cp-small" role="status">{items.length} {items.length===1?l('prestation','treatment'):l('prestations','treatments')}</p>
          <Link href="#catalogue-filters" data-shell-dialog="catalogue-sheet" aria-haspopup="dialog" className={s.filterTrigger} icon="sliders">{l('Filtres et tri','Filters and sorting')}</Link>
          {filtered&&items.length>0&&<Link href={home} icon={null}>{l('Effacer les filtres','Clear filters')}</Link>}
        </div>
        {!wellness&&<p className={s.priceBanner+' cp-small'}><Icon name="info" size={18}/>{l('Les tarifs affichés restent à confirmer par le lieu.','The venue will confirm the listed prices.')}</p>}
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
            <div className={s.cards}>{selected.map((item,index)=>{
              const rate=rateFrom(item);
              const detailId='catalogue-'+item.slug;
              const illustrated=['balayage-soin-coiffage','coloration-simple'].includes(item.slug);
              return <article className={s.card} data-audience={wellness?undefined:familyAudience(family)} key={item.slug}>
                {illustrated&&<Visual image={images.beauty} className={s.cardMedia}/>}
                <div className={s.cardMarker} aria-hidden="true">
                  <span className={s.medallion}><Icon name={wellness?(family==='massage'?'lotus':'heart'):'scissors'} size={20}/></span>
                  <span className="cp-heading-3">{String(index+1).padStart(2,'0')}</span>
                </div>
                <Link href={treatmentPath(locale,kind,item.slug)+filtered} data-shell-dialog={detailId} aria-haspopup="dialog" className={s.cardLink}>
                  <span className="cp-eyebrow" aria-hidden="true">{familyName(family,locale)}</span>
                  <span className="cp-heading-3">{item[locale]}</span>
                </Link>
                {item.duration!==null && <p className="cp-small">{item.duration} min</p>}
                {rate!==null && <p className="cp-body-strong">{item.variants.length?l('Dès ','From '):''}{priceLabel(rate,locale)}
                  <span className={s.rateNote+' cp-small'}>{unapproved(locale)}</span></p>}
                {rate===null && <p className="cp-small">{l('Sur devis','By quotation')}</p>}
                <dialog id={detailId} className={s.drawer+' '+s.treatmentDrawer} aria-label={item[locale]}>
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
    </div>
  </main>;
}

function CatalogueFilter({id,locale,groups,search,home}:{
  id:string; locale:Locale; groups:string[]; search:Search; home:string;
}) {
  const l=bilingual(locale);
  const family=firstValue(search,'family');
  const audience=firstValue(search,'audience');
  const beauty=groups.includes('styling');
  return <form action={home} className={s.form}>
    {audience&&<input type="hidden" name="audience" value={audience}/>}
    <label className={s.formSearch} htmlFor={id+'-q'}>{l('Rechercher','Search')}
      <input id={id+'-q'} name="q" type="search" defaultValue={firstValue(search,'q')} maxLength={80}/>
    </label>
    <label>{l('Famille','Family')}
      <select name="family" defaultValue={family}>
        <option value="">{l('Toutes les familles','All families')}</option>
        {family.includes(',')&&<option value={family}>{family.split(',').filter(id=>groups.includes(id))
          .map(id=>familyName(id,locale)).join(' · ')}</option>}
        {groups.filter(family=>!audience||familyAudience(family)===audience).map(family=>
          <option value={family} key={family}>{familyName(family,locale)}</option>)}
      </select>
    </label>
    {beauty&&<label>{l('Longueur de cheveux','Hair length')}
      <select name="length" defaultValue={firstValue(search,'length')}>
        <option value="">{l('Toutes les longueurs','All lengths')}</option>
        {Object.entries(lengthLabels).map(([value,labels])=><option key={value} value={value}>{labels[locale]}</option>)}
      </select>
    </label>}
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
  const fixtures=kind==='treatment'?beautyOptions(item.slug):[];
  const rate=fixtures.length?Math.min(...fixtures.map(option=>option.priceXof)):rateFrom(item);
  const rateCaption=fixtures.length?l('Tarif de démonstration','Demo rate'):unapproved(locale);
  const durations=fixtures.map(option=>option.durationMinutes);
  const minDuration=Math.min(...durations);
  const maxDuration=Math.max(...durations);
  const duration=fixtures.length?(minDuration===maxDuration?minDuration:minDuration+'–'+maxDuration):item.duration;
  const quote=kind==='treatment' && isCustomBeauty(item,'');
  const destination=kind==='spa'?'enquiry':quote?'quote':'treatmentRequest';
  const label=kind==='spa'?l('Demander une disponibilité','Ask about availability'):
    quote?l('Demander un devis','Request a quote'):l('Choisir ce soin','Choose this treatment');
  return <div className={s.detail}>
    <div className={s.detailMedia} aria-hidden="true">
      <span className={s.medallion}><Icon name={kind==='spa'?(item.family==='massage'?'lotus':'heart'):'scissors'} size={24}/></span>
    </div>
    <Heading className="cp-heading-1">{item[locale]}</Heading>
    {rate!==null && <p className={s.detailPrice+' cp-body-strong'}>{item.variants.length?l('Dès ','From '):''}{priceLabel(rate,locale)}
      <span className={s.priceChip+' cp-small'}>{rateCaption}</span></p>}
    <dl className={s.facts}>
      <div><dt><Icon name="clock" size={16}/>{l('Durée','Duration')}</dt><dd>{duration===null?l('À préciser','To be confirmed'):`${duration} min`}</dd></div>
      {kind==='spa'&&<div><dt><Icon name="calendar" size={16}/>{l('Disponibilité','Availability')}</dt><dd>{l('Sur demande','On request')}</dd></div>}
    </dl>
    {item.variants.length?<form action={shellPath(locale,destination)} className={s.detail}>
      <input type="hidden" name="treatment" value={item.slug}/>
      <fieldset className={s.variants}>
        <legend className="cp-label">{l('Longueur','Hair length')}</legend>
        {item.variants.map((choice,i)=>{
          const demo=fixtures.find(option=>option.length===choice.length);
          const variantRate=demo?.priceXof??choice.price;
          return <label key={choice.length??'pending'}>
            <input type="radio" name="length" value={choice.length??'pending'} defaultChecked={i===0}/>
            <span>{choice.length?lengthLabels[choice.length as keyof typeof lengthLabels][locale]:l('Longueur à confirmer','Length to be confirmed')}</span>
            <span className="cp-small">{variantRate===null?l('Sur devis','By quotation'):
              priceLabel(variantRate,locale)+' · '+(demo?demo.durationMinutes+' min':unapproved(locale))}</span>
          </label>;
        })}
      </fieldset>
      <div className={s.detailAction}><button className={s.primary+' cp-label'} type="submit">{label}</button></div>
    </form>:<div className={s.detailAction}><ActionLink href={shellPath(locale,destination)+'?treatment='+item.slug}>{label}</ActionLink>
      {kind==='spa'&&<p className="cp-small">{l('Sur demande, sans paiement en ligne.','By enquiry, without online payment.')}</p>}
    </div>}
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
