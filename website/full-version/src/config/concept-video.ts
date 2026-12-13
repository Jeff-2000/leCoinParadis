import type {Locale} from '@/i18n/locales';

export type ConceptVideo={file:string; captions:Record<Locale,string>; transcript:Record<Locale,string>};
export function approvedConceptVideo():ConceptVideo|null {
  return null;
}
