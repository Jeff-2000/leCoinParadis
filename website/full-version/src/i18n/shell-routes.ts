import type { Locale } from './locales';

// Explicit pairs from the development map. English slugs for steps and legal
// pages complete the map where FigJam specifies only the French destination.
export const shellRoutes = {
  home: {fr:'',en:'',label:'t/013'},
  venue: {fr:'le-lieu',en:'the-venue',label:'t/179'},
  restaurant: {fr:'restaurant',en:'restaurant',label:'t/399'},
  beauty: {fr:'esthetique-coiffure',en:'beauty-hair',label:'t/143'},
  experiences: {fr:'univers',en:'experiences',label:'t/488'},
  contact: {fr:'contact',en:'contact',label:'t/015'},
  bookings: {fr:'mon-espace',en:'my-bookings',label:'t/490'},
  book: {fr:'reserver',en:'book',label:'t/279'},
  table: {fr:'restaurant/reserver',en:'restaurant/book',label:'t/282'},
  treatment: {fr:'esthetique-coiffure/prestations',en:'beauty-hair/treatments',label:'t/057'},
  legal: {fr:'mentions-legales',en:'legal-notice',label:'t/207'},
  privacy: {fr:'confidentialite',en:'privacy',label:'t/074'},
  terms: {fr:'conditions',en:'booking-terms',label:'t/073'},
  cookies: {fr:'cookies',en:'cookies',label:'t/400'},
} as const;

export type ShellRoute = keyof typeof shellRoutes;
export const shellKeys = Object.keys(shellRoutes) as ShellRoute[];
export const headerRoutes = ['home','venue','restaurant','beauty','experiences','contact','bookings'] as const;
export const legalRoutes = ['legal','privacy','terms','cookies'] as const;
export const bookingRoutes = ['table','treatment','contact'] as const;

export function shellPath(locale: Locale, route: ShellRoute) {
  const slug = shellRoutes[route][locale];
  return slug ? '/'+locale+'/'+slug : '/'+locale;
}

export function shellRouteAt(locale: Locale, path: string) {
  const normalized = path.replace(/\/$/, '');
  return shellKeys.find(route=>shellPath(locale,route)===normalized);
}

export function shellAlternates(route: ShellRoute) {
  return {languages:{fr:shellPath('fr',route),en:shellPath('en',route),'x-default':shellPath('fr',route)}};
}
