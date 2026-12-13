import type {Locale} from './locales';
import {shellRoutes} from './shell-routes';

const routes = {
  table: shellRoutes.table, book: shellRoutes.book,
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
