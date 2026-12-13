import {LegalPage} from '@/components/public-pages/legal';
import {Lesson,StayRequest} from '@/components/public-pages/requests';
import {experienceCategory} from '@/components/brand-pages/discovery';
import {Shell} from '@/components/shell/Shell';
import {BrandPage} from '@/components/brand-pages/BrandPage';
import {isPublicPage} from '@/components/brand-pages/content';
import {Catalogue,TreatmentPage} from '@/components/public-pages/catalogue';
import {filterParams,firstValue,treatmentAt,treatmentPath,type CatalogueKind} from '@/content/catalogue';
import type {Locale} from '@/i18n/locales';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {isLocale, translator} from '@/i18n/locales';
import {shellAlternates,shellKeys,shellPath,shellRouteAt,shellRoutes} from '@/i18n/shell-routes';
import {ActionLink} from '@/components/controls/actions';
import styles from '../smoke.module.css';

const catalogueRoutes:readonly CatalogueKind[]=['treatment','spa'];

function catalogueAt(locale:Locale,path:string) {
  for (const kind of catalogueRoutes) {
    if (path===shellPath(locale,kind)) return {kind,item:undefined};
    const item=treatmentAt(locale,path,kind);
    if(item)return {kind,item};
  }
}

type Props = PageProps<'/[locale]/[...destination]'>;
export const dynamicParams = true;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale,destination}=await params;
  if(!isLocale(locale)) notFound();
  const path='/'+locale+'/'+destination.join('/');
  const match=catalogueAt(locale,path);
  if(match?.item) {
    const fr=treatmentPath('fr',match.kind,match.item.slug);
    const en=treatmentPath('en',match.kind,match.item.slug);
    return {title:match.item[locale]+' · Le Coin Paradis',alternates:{languages:{fr,en,'x-default':fr}}};
  }
  const route=shellRouteAt(locale,path);
  if(!route) return {title:locale==='fr'?'Page introuvable':'Page not found'};
  return {
    title:translator(locale)(shellRoutes[route].label)+' · Le Coin Paradis',
    alternates:shellAlternates(route),
  };
}

export function generateStaticParams({params}: {params:{locale:string}}) {
  const {locale}=params;
  if(!isLocale(locale)) return [];
  return shellKeys.filter(key=>key!=='home'&&key!=='contact'&&key!=='enquiry'&&key!=='upcoming'&&key!=='studio'&&key!=='vehicles'&&key!=='quote').map(key=>({destination:shellRoutes[key][locale].split('/')}));
}

export default async function Destination({params,searchParams}: Props) {
  const {locale,destination}=await params;
  if(!isLocale(locale)) notFound();
  const path='/'+locale+'/'+destination.join('/');
  const match=catalogueAt(locale,path);
  if(match) {
    const {kind,item}=match;
    const search=await searchParams;
    const other=locale==='fr'?'en':'fr';
    const equivalent=item?treatmentPath(other,kind,item.slug):shellPath(other,kind);
    return <Shell locale={locale} route={kind==='spa'?'wellness':'beauty'} languageHref={equivalent+filterParams(search)}>
      {item?<TreatmentPage locale={locale} kind={kind} item={item} search={search}/>:
        <Catalogue locale={locale} kind={kind} search={search}/>}
    </Shell>;
  }
  const route=shellRouteAt(locale,path);
  if(!route) notFound();
  if(route==='legal'||route==='privacy'||route==='terms'||route==='cookies')return <Shell locale={locale} route={route}><LegalPage locale={locale} route={route}/></Shell>;
  if(route==='nights') {
    const search=await searchParams;
    const query=new URLSearchParams();
    for(const key of ['arrival','departure','month']) {
      const value=firstValue(search,key);
      if(value)query.set(key,value.slice(0,10));
    }
    const languageHref=shellPath(locale==='fr'?'en':'fr',route)+(query.size?'?'+query:'');
    return <Shell locale={locale} route={route} languageHref={languageHref}><StayRequest locale={locale} search={search}/></Shell>;
  }
  if(route==='piano'||route==='singing') return <Shell locale={locale} route={route}><Lesson locale={locale} kind={route}/></Shell>;
  if(route==='experiences') {
    const category=experienceCategory((await searchParams).category);
    const other=locale==='fr'?'en':'fr';
    const languageHref=shellPath(other,route)+(category?'?category='+category:'');
    return <Shell locale={locale} route={route} languageHref={languageHref}><BrandPage locale={locale} route={route} category={category}/></Shell>;
  }
  if(isPublicPage(route)) return <Shell locale={locale} route={route}><BrandPage locale={locale} route={route}/></Shell>;
  const t=translator(locale);
  const fr=locale==='fr';
  return <Shell locale={locale} route={route}><main id="main-content" tabIndex={-1} className={styles.fixture}>
    <div>
      <p className="cp-small">{t('t/117')} · {fr?'Aperçu de navigation':'Navigation preview'}</p>
      <h1 className="cp-display-l">{t(shellRoutes[route].label)}</h1>
    </div>
    {route==='book' && <div className={styles.actions}>
      <ActionLink href={shellPath(locale,'table')}>{t('t/282')}</ActionLink>
      <ActionLink href={shellPath(locale,'treatment')} kind="secondary">{t('t/057')}</ActionLink>
      <ActionLink href={shellPath(locale,'contact')} kind="outline">{t('t/446')}</ActionLink>
    </div>}
    {route==='table' && <label className={styles.sampleInput+' cp-label'}>
      {fr?'Nombre de convives · exemple':'Guest count · sample'}
      <input type="number" min="1" max="10" defaultValue="2" className="cp-body"/>
    </label>}
    <p className="cp-body">{t('t/480')}</p>
  </main></Shell>;
}
