import type {Locale} from './locales';
import {shellRoutes} from './shell-routes';

const routes = {
  table: shellRoutes.table, book: shellRoutes.book, salon: shellRoutes.treatmentRequest,
  wellness: {fr:'bien-etre/apercu-prive',en:'wellness/private-preview'},
  group: {fr:'restaurant/grande-table', en:'restaurant/large-party'},
  checkout: {fr:'reservation/coordonnees', en:'booking/details'},
  payment: {fr:'reservation/acompte', en:'booking/deposit'},
  status: {fr:'reservation/statut', en:'booking/status'},
  confirmed: {fr:'reservation/confirmee', en:'booking/confirmed'},
};
export type Stage = keyof typeof routes;
export const stagePath = (locale:Locale, stage:Stage) => '/'+locale+'/'+routes[stage][locale];
export const stageAt = (locale:Locale,path:string) =>
  (Object.keys(routes) as Stage[]).find(stage=>stagePath(locale,stage)===path);

export function selection(search:Record<string,string|string[]|undefined>) {
  const query = new URLSearchParams();
  for(const key of ['date','month','time','party','choose','review','issue']) {
    const value=search[key];
    if(typeof value==='string' && /^[0-9:-]{1,10}$/.test(value)) query.set(key,value);
  }
  return query.size?'?'+query:'';
}

export type ServiceKind = 'restaurant'|'beauty'|'wellness';

export function serviceKind(value:unknown):ServiceKind {
  return value==='beauty'||value==='wellness'?value:'restaurant';
}

export function bookingEntry(kind:ServiceKind):Stage {
  return kind==='beauty'?'salon':kind==='wellness'?'wellness':'table';
}

export function bookingPath(locale:Locale,stage:Stage,kind:ServiceKind,search?:URLSearchParams) {
  const params=new URLSearchParams(search);
  if(kind!=='restaurant' && stage!==bookingEntry(kind))params.set('service',kind);
  return stagePath(locale,stage)+(params.size?'?'+params:'');
}

export function bookingSelection(search:Record<string,string|string[]|undefined>) {
  const params=new URLSearchParams(selection(search));
  if(typeof search.treatment==='string' && /^[a-z0-9-]{1,100}$/.test(search.treatment))
    params.set('treatment',search.treatment);
  if(typeof search.length==='string' && /^[CML]$/.test(search.length))
    params.set('length',search.length);
  return params;
}
