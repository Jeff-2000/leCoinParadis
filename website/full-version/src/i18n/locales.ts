import { createTranslator } from 'next-intl';
import fr from './generated/fr.json';
import en from './generated/en.json';

const messages = { fr, en } as const;
export type Locale = keyof typeof messages;
export const locales = ['fr', 'en'] as const;
export const paths = { fr: '/fr', en: '/en' } as const;

export function isLocale(value: string): value is Locale {
  return locales.some(locale => locale === value);
}

// Called from server components only. No client translation payload.
export function translator(locale: Locale) {
  return createTranslator({ locale, messages: messages[locale] });
}
