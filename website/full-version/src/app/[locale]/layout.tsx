import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale, locales, translator } from '@/i18n/locales';
import '@/styles/generated/figma.css';
import '@/styles/base.css';

export async function generateMetadata({params}: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = translator(locale);
  return {
    title: [t('t/597'), t('t/117')].join(' · '),
    robots: { index: false, follow: false },
  };
}
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map(locale => ({ locale }));
}

export default async function RootLayout({children, params}: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale}><body>{children}</body></html>;
}
