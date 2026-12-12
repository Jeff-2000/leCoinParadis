import { Catalogue } from './Catalogue';

export default async function Design({searchParams}: PageProps<'/design'>) {
  const { section, lang, theme, preview } = await searchParams;
  return <Catalogue initialSection={typeof section === 'string' ? section : ''}
    initialLocale={lang === 'en' ? 'en' : 'fr'} embedded={preview === '1'}
    initialTheme={theme === 'dark' || theme === 'light' ? theme : 'system'} />;
}
