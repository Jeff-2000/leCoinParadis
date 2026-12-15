import {localizedNext,safeNext} from '@/server/account/access';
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
import {RestaurantFlow} from '@/components/restaurant';
import {stageAt,stagePath} from '@/i18n/restaurant-routes';
import {AccountFlow} from '@/components/account/AccountFlow';
import {accountViewAt} from '@/i18n/account-routes';
import {expandedEnabled} from '@/server/booking/expanded';
import styles from '../smoke.module.css';

// Account and retrieval views exist only in the private expanded preview.
function accountAt(locale:Locale,destination:string[]) {
  if(!expandedEnabled() || destination[0]!==shellRoutes.bookings[locale])return undefined;
  return accountViewAt(locale,destination.slice(1));
}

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
  if(accountAt(locale,destination))return {title:(locale==='fr'?'Mon espace':'My bookings')+' · Le Coin Paradis'};
  const stage=stageAt(locale,path);
  if(stage && stage!=='table' && stage!=='book' && stage!=='salon'){
    const fr=stagePath('fr',stage),en=stagePath('en',stage);
    return {title:(locale==='fr'?'Réservation':'Booking')+' · Le Coin Paradis',alternates:{languages:{fr,en,'x-default':fr}}};
  }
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
  return shellKeys.filter(key=>key!=='book'&&key!=='table'&&key!=='treatmentRequest'&&key!=='home'&&key!=='contact'&&key!=='enquiry'&&key!=='upcoming'&&key!=='studio'&&key!=='vehicles'&&key!=='quote'&&key!=='bookings').map(key=>({destination:shellRoutes[key][locale].split('/')}));
}

export default async function Destination({params,searchParams}: Props) {
  const {locale,destination}=await params;
  if(!isLocale(locale)) notFound();
  const path='/'+locale+'/'+destination.join('/');
  const view=accountAt(locale,destination);
  if(view){
    const search=await searchParams;
    const query=new URLSearchParams(Object.entries(search).flatMap(([key,value])=>typeof value==='string'?[[key,value.slice(0,200)]]:[]));
    return <AccountFlow locale={locale} view={view} query={query}/>;
  }
  const stage=stageAt(locale,path);
  if(stage)return <RestaurantFlow locale={locale} stage={stage} search={await searchParams}/>;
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
  if(route==='legal'||route==='privacy'||route==='terms'||route==='cookies'){
    // A validated same-site return path restores the exact checkout or account step.
    const from=safeNext(firstValue(await searchParams,'from'),'');
    const other=locale==='fr'?'en':'fr';
    const alternate=localizedNext(from,other,'');
    const languageHref=shellPath(other,route)+(alternate?'?'+new URLSearchParams({from:alternate}):'');
    return <Shell locale={locale} route={route} languageHref={languageHref}><LegalPage locale={locale} route={route} from={from}/></Shell>;
  }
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
    <p className="cp-body">{t('t/480')}</p>
  </main></Shell>;
}
