import {notFound} from 'next/navigation';
import {Contact} from '@/components/public-pages/contact';
import {Shell} from '@/components/shell/Shell';
import {validDay} from '@/components/booking/calendar-dates';
import {firstValue} from '@/content/catalogue';
import {isLocale,translator} from '@/i18n/locales';
import {shellAlternates,shellPath} from '@/i18n/shell-routes';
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
  const search=await searchParams;
  const arrival=firstValue(search,'arrival'),departure=firstValue(search,'departure');
  const languageHref=validDay(arrival)&&validDay(departure)&&departure>arrival?
    shellPath(locale==='fr'?'en':'fr',route)+'?'+new URLSearchParams({arrival,departure})+'#demande':undefined;
  return <Shell locale={locale} route={route} languageHref={languageHref}>
    <main className={s.page} id="main-content" data-public-page="contact" tabIndex={-1}><Contact locale={locale} entry={route} search={search}/></main>
  </Shell>;
}
