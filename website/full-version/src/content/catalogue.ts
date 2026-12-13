import items from './catalogue.gen.json';
import type {Locale} from '@/i18n/locales';
import {shellPath} from '../i18n/shell-routes';

export type Treatment=typeof items[number];
export type CatalogueKind='treatment'|'spa';
export type Search=Record<string,string|string[]|undefined>;

export const families={
  colour:{fr:'Coloration femme',en:'Women’s colour'},
  styling:{fr:'Coupes et coiffage femme',en:'Women’s cuts and styling'},
  extensions:{fr:'Extensions et tresses',en:'Extensions and braids'},
  texture:{fr:'Défrisage et texture femme',en:'Women’s relaxers and texture'},
  'hair-care':{fr:'Soins capillaires',en:'Hair treatments'},
  barber:{fr:'Coupes et barbe',en:'Haircuts and beard grooming'},
  'men-colour':{fr:'Coloration homme',en:'Men’s colour'},
  'curly-wave':{fr:'Curly et wave',en:'Curls and waves'},
  facial:{fr:'Soins du visage homme',en:'Men’s facials'},
  'hair-removal':{fr:'Épilation',en:'Hair removal'},
  nails:{fr:'Onglerie',en:'Nails'},
  makeup:{fr:'Maquillage',en:'Makeup'},
  massage:{fr:'Massages',en:'Massages'},
  jacuzzi:{fr:'Jacuzzi',en:'Jacuzzi'},
} as const;

export function familyName(family:string,locale:Locale) {
  return families[family as keyof typeof families][locale];
}

export function familyAudience(family:string) {
  if(['barber','men-colour','curly-wave','facial'].includes(family))return 'men';
  if(['hair-removal','nails','makeup'].includes(family))return 'beauty';
  return 'women';
}

export function catalogue(kind:CatalogueKind) {
  return items.filter(item=>(item.family==='massage'||item.family==='jacuzzi')===(kind==='spa'));
}

export function rateFrom(item:Treatment) {
  const prices=[item.price,...item.variants.map(choice=>choice.price)].filter((value):value is number=>value!==null);
  return prices.length?Math.min(...prices):null;
}

export const priceLabel=(price:number,locale:Locale)=>new Intl.NumberFormat(locale==='fr'?'fr-CI':'en-GB').format(price)+' FCFA';
export const unapproved=(locale:Locale)=>locale==='fr'?'Tarif à valider':'Price to be confirmed';

export function treatmentPath(locale:Locale,kind:CatalogueKind,slug:string) {
  return shellPath(locale,kind)+'/'+slug;
}

export function treatmentAt(locale:Locale,url:string,kind:CatalogueKind) {
  const prefix=shellPath(locale,kind)+'/';
  return url.startsWith(prefix)?catalogue(kind).find(item=>item.slug===url.slice(prefix.length)):undefined;
}

export function firstValue(search:Search,key:string) {
  const value=search[key];
  return typeof value==='string'?value:'';
}
const fold=(value:string)=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export const catalogueQueryKeys=['q','audience','family','length','max','minutes','sort'] as const;
export function filterParams(search:Search) {
  const params=new URLSearchParams();
  for(const key of catalogueQueryKeys){
    const value=firstValue(search,key).slice(0,80);
    if(value)params.set(key,value);
  }
  const query=params.toString();
  return query?'?'+query:'';
}

export function filterCatalogue(kind:CatalogueKind,locale:Locale,search:Search) {
  const q=fold(firstValue(search,'q').trim().slice(0,80));
  const selectedFamilies=firstValue(search,'family').slice(0,80).split(',').filter(Boolean);
  const audience=firstValue(search,'audience');
  const length=firstValue(search,'length');
  const max=Number(firstValue(search,'max'));
  const minutes=Number(firstValue(search,'minutes'));
  const sort=firstValue(search,'sort');
  const result=catalogue(kind).filter(item=>{
    if(kind==='treatment'&&audience&&familyAudience(item.family)!==audience)return false;
    if(selectedFamilies.length&&!selectedFamilies.includes(item.family))return false;
    if(kind==='treatment'&&length&&!item.variants.some(choice=>choice.length===length))return false;
    if(q&&!fold(item.fr+' '+item.en+' '+familyName(item.family,locale)).includes(q))return false;
    const price=rateFrom(item);
    if(max>0&&(price===null||price>max))return false;
    return !(minutes>0&&(item.duration===null||item.duration>minutes));
  });
  const name=(a:Treatment,b:Treatment)=>a[locale].localeCompare(b[locale],locale);
  return result.sort((a,b)=>{
    if(sort==='price')return (rateFrom(a)??Infinity)-(rateFrom(b)??Infinity)||name(a,b);
    if(sort==='duration')return (a.duration??Infinity)-(b.duration??Infinity)||name(a,b);
    return name(a,b);
  });
}
