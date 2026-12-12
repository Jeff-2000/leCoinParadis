import {Shell} from '@/components/shell/Shell';
import {BrandPage} from '@/components/brand-pages/BrandPage';
import {isPublicPage} from '@/components/brand-pages/content';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {isLocale, translator} from '@/i18n/locales';
import {shellAlternates,shellKeys,shellPath,shellRouteAt,shellRoutes} from '@/i18n/shell-routes';
import {ActionLink} from '@/components/controls/actions';
import styles from '../smoke.module.css';

type Props = PageProps<'/[locale]/[...destination]'>;
export const dynamicParams = true;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale,destination}=await params;
  if(!isLocale(locale)) notFound();
  const route=shellRouteAt(locale,'/'+locale+'/'+destination.join('/'));
  if(!route) return {title:locale==='fr'?'Page introuvable':'Page not found'};
  return {
    title:translator(locale)(shellRoutes[route].label)+' · Le Coin Paradis',
    alternates:shellAlternates(route),
  };
}

export function generateStaticParams({params}: {params:{locale:string}}) {
  const {locale}=params;
  if(!isLocale(locale)) return [];
  return shellKeys.filter(key=>key!=='home').map(key=>({destination:shellRoutes[key][locale].split('/')}));
}

export default async function Destination({params}: Props) {
  const {locale,destination}=await params;
  if(!isLocale(locale)) notFound();
  const route=shellRouteAt(locale,'/'+locale+'/'+destination.join('/'));
  if(!route) notFound();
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
