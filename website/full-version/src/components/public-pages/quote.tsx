import {notFound} from 'next/navigation';
import {Shell} from '@/components/shell/Shell';
import {Contact} from './contact';
import type {Search} from '@/content/catalogue';
import type {Locale} from '@/i18n/locales';
import s from '@/components/brand-pages/brand.module.css';

export async function QuoteRoute({params,searchParams,preferred}:{
  params:Promise<{locale:string}>; searchParams:Promise<Search>; preferred:Locale;
}) {
  const {locale}=await params;
  if(locale!==preferred)notFound();
  return <Shell locale={locale} route="quote">
    <main id="main-content" tabIndex={-1} className={s.page}><Contact locale={locale} entry="quote" search={await searchParams}/></main>
  </Shell>;
}
