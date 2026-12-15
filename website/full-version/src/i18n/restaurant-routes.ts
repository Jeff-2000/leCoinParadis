import type {Locale} from './locales';
import {shellRoutes} from './shell-routes';

const routes = {
  table: shellRoutes.table, book: shellRoutes.book, salon: shellRoutes.treatmentRequest,
  wellness: {fr:'bien-etre/apercu-prive',en:'wellness/private-preview'},
  stay: {fr:'hebergement/apercu-prive',en:'stays/private-preview'},
  lesson: {fr:'piano-chant/apercu-prive',en:'piano-singing/private-preview'},
  quoteView: {fr:'devis/consulter',en:'quote/view'},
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

export const serviceKinds = ['restaurant','beauty','wellness','stay','lesson','quote'] as const;
export type ServiceKind = typeof serviceKinds[number];
export const expandedKinds = ['stay','lesson','quote'] as const;
export const isExpandedKind = (kind:ServiceKind) => (expandedKinds as readonly string[]).includes(kind);

export function serviceKind(value:unknown):ServiceKind {
  return serviceKinds.find(kind=>kind===value) ?? 'restaurant';
}

export function bookingEntry(kind:ServiceKind):Stage {
  return kind==='beauty'?'salon':kind==='wellness'?'wellness':kind==='stay'?'stay':kind==='lesson'?'lesson':
    kind==='quote'?'quoteView':'table';
}

export function bookingPath(locale:Locale,stage:Stage,kind:ServiceKind,search?:URLSearchParams) {
  const params=new URLSearchParams(search);
  if(kind!=='restaurant' && stage!==bookingEntry(kind))params.set('service',kind);
  return stagePath(locale,stage)+(params.size?'?'+params:'');
}

export function checkoutContext(search:URLSearchParams,stage:Stage,extra?:URLSearchParams) {
  const params=new URLSearchParams(extra);
  const quote=search.get('quote'), hold=search.get('hold');
  if(quote)params.set('quote',quote);
  if(hold && stage!=='quoteView')params.set('hold',hold);
  return params;
}

export function bookingSelection(search:Record<string,string|string[]|undefined>) {
  const params=new URLSearchParams(selection(search));
  if(typeof search.treatment==='string' && /^[a-z0-9-]{1,100}$/.test(search.treatment))
    params.set('treatment',search.treatment);
  if(typeof search.length==='string' && /^[CML]$/.test(search.length))
    params.set('length',search.length);
  // Expanded journeys keep only well-formed task data across language and theme changes.
  const keep:[string,RegExp][]=[['room',/^room-[a-z]{1,20}$/],['arrival',/^\d{4}-\d{2}-\d{2}$/],
    ['departure',/^\d{4}-\d{2}-\d{2}$/],['guests',/^\d{1,2}$/],['discipline',/^(piano|singing)$/],
    ['format',/^(single|package)$/],['mode',/^(recurring|flexible)$/],['first',/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/],
    ['swap',/^[0-9T:,=-]{1,200}$/],['quote',/^[0-9a-f-]{36}$/],['hold',/^[0-9a-f-]{36}$/],['method',/^(card|wave|orange_money)$/],['price',/^1$/]];
  for(const [key,pattern] of keep){
    const value=search[key];
    if(typeof value==='string' && pattern.test(value))params.set(key,value);
  }
  return params;
}
