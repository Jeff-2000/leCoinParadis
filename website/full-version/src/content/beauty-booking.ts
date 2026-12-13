import {catalogue, rateFrom} from './catalogue';
import fixtures from './beauty-fixtures.json';
import type {Locale} from '../i18n/locales';

export function beautyOffer(slug:string) {
  return catalogue('treatment').find(item => item.slug===slug);
}

export function isCustomBeauty(item:NonNullable<ReturnType<typeof beautyOffer>>, length:string) {
  const variant = item.variants.find(option=>option.length===length);
  return item.slug==='maquillage-mariage' || item.fr.includes('(sur devis)') ||
    rateFrom(item)===null || (variant!==undefined && variant.price===null);
}

export const beautyOptions = (slug:string) => fixtures.filter(option=>option.slug===slug);
export const beautyVariantKey = (slug:string,length:string) => 'salon-'+slug+(length?'-'+length:'');
export const beautyStation = 'salon-demonstration';
// Fictional starts relative to the 10 h review shift.
export const beautyStartMinutes = [0,60,105,180,240,330,390] as const;

export function beautyLength(locale:Locale,length:string) {
  const fr=locale==='fr';
  if(length==='C')return fr?'Courts':'Short';
  if(length==='M')return fr?'Mi-longs':'Medium';
  if(length==='L')return fr?'Longs':'Long';
  return '';
}
