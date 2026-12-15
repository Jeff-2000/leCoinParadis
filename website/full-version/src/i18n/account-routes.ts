import type {Locale} from './locales';

// Account and retrieval views under the existing Mon espace / My bookings pair.
export const accountViews = {
  home: {fr:'',en:''},
  signIn: {fr:'connexion',en:'sign-in'},
  guest: {fr:'sans-compte',en:'guest-access'},
  link: {fr:'lien',en:'link'},
  booking: {fr:'reservation',en:'booking'},
  lessons: {fr:'cours',en:'lessons'},
  outbox: {fr:'apercu-prive/boite',en:'private-preview/outbox'},
  desk: {fr:'apercu-prive/devis',en:'private-preview/quotes'},
} as const;
export type AccountView = keyof typeof accountViews;
const base = {fr:'/fr/mon-espace',en:'/en/my-bookings'} as const;

export function accountPath(locale:Locale,view:AccountView,query?:URLSearchParams|Record<string,string>) {
  const slug=accountViews[view][locale];
  const params=new URLSearchParams(query);
  return base[locale]+(slug?'/'+slug:'')+(params.size?'?'+params:'');
}

export function accountViewAt(locale:Locale,segments:string[]|undefined):AccountView|undefined {
  const slug=(segments??[]).join('/');
  return (Object.keys(accountViews) as AccountView[]).find(view=>accountViews[view][locale]===slug);
}
