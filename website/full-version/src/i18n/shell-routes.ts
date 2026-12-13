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
  wellness: {fr:'bien-etre',en:'wellness',label:'t/048'},
  stays: {fr:'hebergement',en:'stays',label:'t/168'},
  music: {fr:'piano-chant',en:'piano-singing',label:'t/235'},
  upcoming: {fr:'a-venir',en:'coming-soon',label:'t/381'},
  bookings: {fr:'mon-espace',en:'my-bookings',label:'t/490'},
  book: {fr:'reserver',en:'book',label:'t/279'},
  table: {fr:'restaurant/reserver',en:'restaurant/book',label:'t/282'},
  treatment: {fr:'esthetique-coiffure/prestations',en:'beauty-hair/treatments',label:'t/057'},
  treatmentRequest: {fr:'esthetique-coiffure/creneau',en:'beauty-hair/choose-a-time',label:'t/059'},
  spa: {fr:'bien-etre/prestations',en:'wellness/treatments',label:'t/204'},
  massage: {fr:'bien-etre/prestations/massage-anti-stress',en:'wellness/treatments/anti-stress-massage',label:'t/201'},
  jacuzzi: {fr:'bien-etre/prestations/acces-jacuzzi',en:'wellness/treatments/jacuzzi',label:'t/420'},
  nights: {fr:'hebergement/dates',en:'stays/dates',label:'t/107'},
  piano: {fr:'piano-chant/piano',en:'piano-singing/piano',label:'t/637'},
  singing: {fr:'piano-chant/chant',en:'piano-singing/singing',label:'t/639'},
  enquiry: {fr:'contact/demande',en:'contact/enquiry',label:'t/382'},
  studio: {fr:'a-venir/studio',en:'coming-soon/studio',label:'t/296'},
  vehicles: {fr:'a-venir/vehicules',en:'coming-soon/vehicles',label:'t/186'},
  quote: {fr:'devis/demande',en:'quote/request',label:'t/108'},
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
