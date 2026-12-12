import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale, locales, translator } from '@/i18n/locales';
import {appearanceScript} from '@/components/shell/appearance-settings';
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
export function generateStaticParams() {
  return locales.map(locale => ({ locale }));
}

export default async function RootLayout({children, params}: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{__html:appearanceScript}}/>
      <script src="/shell-controls.js" defer/>
    </head>
    <body>{children}</body>
  </html>;
}
