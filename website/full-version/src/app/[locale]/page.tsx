import {BrandPage} from '@/components/brand-pages/BrandPage';
import {Shell} from '@/components/shell/Shell';
import {isLocale} from '@/i18n/locales';
import {shellAlternates} from '@/i18n/shell-routes';
import {notFound} from 'next/navigation';

export const metadata={title:'Le Coin Paradis',alternates:shellAlternates('home')};

export default async function Home({params}: PageProps<'/[locale]'>) {
  const {locale}=await params;
  if (!isLocale(locale)) notFound();
  return <Shell locale={locale} route="home"><BrandPage locale={locale} route="home"/></Shell>;
}
