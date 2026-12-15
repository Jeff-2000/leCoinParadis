import type {IconName} from '@/components/Icon';
import type {Locale} from '@/i18n/locales';

export const publicPages = ['home','experiences','venue','restaurant','beauty','wellness','stays','music'] as const;
export type PublicPage = typeof publicPages[number];
export function isPublicPage(route: string): route is PublicPage {
  return publicPages.some(page => page === route);
}

export function bilingual(locale: Locale) {
  return (fr: string, en: string) => locale === 'fr' ? fr : en;
}

export const serviceRoutes = ['restaurant','beauty','wellness','stays','music'] as const;
export type Service = typeof serviceRoutes[number];
export type EditorialImage={name:string; width:880|1040};
const editorialImage=(name:string,width:EditorialImage['width']=880):EditorialImage=>({name,width});
export const images = {
  hero:editorialImage('home',1040),
  restaurant:editorialImage('restaurant',1040),
  beauty:editorialImage('beauty',1040),
};
export const art = {
  dining: editorialImage('dining-detail'),
  salon: editorialImage('beauty-detail'),
  wellness: editorialImage('wellness'),
  stays: editorialImage('stays'),
  music: editorialImage('music'),
  singing: editorialImage('singing'),
  studio: editorialImage('studio'),
  vehicles: editorialImage('vehicles'),
};
export const services = {
  restaurant: {icon:'utensils', eyebrow:'t/399', image:images.restaurant, detail:art.dining, signature:['Saveurs','Flavours'], band:['Saveurs','Flavours'], action:'t/282', destination:'table'},
  beauty: {icon:'scissors', eyebrow:'t/143', image:images.beauty, detail:art.salon, signature:['Éclat','Glow'], band:['Éclat','Glow'], action:'t/057', destination:'treatment'},
  wellness: {icon:'lotus', eyebrow:'t/048', image:art.wellness, signature:['Pause','Pause'], band:['Sérénité','Serenity'], action:'t/204', destination:'spa'},
  stays: {icon:'bed', eyebrow:'t/168', image:art.stays, signature:['Séjour','Stay'], band:['Repos','Rest'], action:'t/107', destination:'nights'},
  music: {icon:'music', eyebrow:'t/235', image:art.music, signature:['Accords','Chords'], band:['Harmonie','Harmony'], action:'t/500', destination:'enquiry'},
} as const satisfies Record<Service,{icon:IconName; eyebrow:string; image:EditorialImage; detail?:EditorialImage; signature:readonly [string,string]; band:readonly [string,string]; action:string; destination:string}>;
