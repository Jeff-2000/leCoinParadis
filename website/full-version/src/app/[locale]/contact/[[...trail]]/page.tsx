import {notFound} from 'next/navigation';
import {Contact} from '@/components/public-pages/contact';
import {Shell} from '@/components/shell/Shell';
import {isLocale,translator} from '@/i18n/locales';
import {shellAlternates} from '@/i18n/shell-routes';
import s from '@/components/brand-pages/brand.module.css';

type Props=PageProps<'/[locale]/contact/[[...trail]]'>;
async function context(params:Props['params']) {
  const {locale,trail}=await params;
  if(!isLocale(locale))notFound();
  const entry=locale==='fr'?'demande':'enquiry';
  if(trail?.length&&(trail.length!==1||trail[0]!==entry))notFound();
  return {locale,route:trail?.length?'enquiry':'contact'} as const;
}
export async function generateMetadata({params}:Props) {
  const {locale,route}=await context(params);
  return {title:translator(locale)(route==='contact'?'t/015':'t/382')+' · Le Coin Paradis',alternates:shellAlternates(route)};
}
export default async function ContactRoute({params,searchParams}:Props) {
  const {locale,route}=await context(params);
  return <Shell locale={locale} route={route}>
    <main className={s.page} id="main-content" data-public-page="contact" tabIndex={-1}><Contact locale={locale} entry={route} search={await searchParams}/></main>
  </Shell>;
}
