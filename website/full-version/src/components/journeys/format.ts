import {business} from '@/config/business';
import type {Locale} from '@/i18n/locales';

const tag=(locale:Locale)=>locale==='fr'?'fr-FR':'en-GB';
export const money=(locale:Locale,amount:number)=>amount.toLocaleString(tag(locale))+' FCFA';
export function dayLabel(locale:Locale,value:string|Date,style:'long'|'short'='long') {
  const date=typeof value==='string'?new Date(value.length===10?value+'T12:00:00Z':value):value;
  return date.toLocaleDateString(tag(locale),style==='long'?
    {timeZone:business.timeZone,weekday:'long',day:'numeric',month:'long'}:
    {timeZone:business.timeZone,day:'numeric',month:'short'});
}
export function fullDate(locale:Locale,value:string|Date) {
  const date=typeof value==='string'?new Date(value.length===10?value+'T12:00:00Z':value):value;
  return date.toLocaleDateString(tag(locale),{timeZone:business.timeZone,day:'numeric',month:'short',year:'numeric'});
}
export function timeLabel(locale:Locale,value:string|Date) {
  const date=typeof value==='string'?new Date(value):value;
  return date.toLocaleTimeString(tag(locale),{timeZone:business.timeZone,hour:'numeric',minute:'2-digit',hour12:locale==='en'})
    .replace(':',locale==='fr'?' h ':':').replace(/^0(?=\d)/,'').toLowerCase();
}
export const when=(locale:Locale,value:string|Date)=>dayLabel(locale,value)+' · '+timeLabel(locale,value);
