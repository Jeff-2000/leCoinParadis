import {Shell} from '@/components/shell/Shell';
import { notFound } from 'next/navigation';
import { isLocale, paths, translator } from '@/i18n/locales';
import {shellAlternates} from '@/i18n/shell-routes';
import styles from './smoke.module.css';

export const metadata = {alternates:shellAlternates('home')};

// Temporary noindex fixture for testing the Phase 0 pipeline, replaced at P3.
export default async function Setup({params}: PageProps<'/[locale]'>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const other = locale === 'fr' ? 'en' : 'fr';
  const t = translator(locale);
  return (
    <Shell locale={locale} route="home">
    <main id="main-content" tabIndex={-1} className={styles.fixture}>
      <div className={styles.meta}>
        <span className="cp-small">{t('t/117')}</span>
        <a href={paths[other]} lang={other} hrefLang={other} className="cp-label">
          {t('ui/lang_alt')}
        </a>
      </div>
      <div>
        <p className="cp-eyebrow">{t('t/522')}</p>
        <h1 className="cp-display-xl">{t('t/597')}</h1>
      </div>
      <p className="cp-body">{t('t/480')}</p>
    </main>
    </Shell>
  );
}
