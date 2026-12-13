import type {MetadataRoute} from 'next';
import {catalogue,treatmentPath} from '@/content/catalogue';
import {shellPath,type ShellRoute} from '@/i18n/shell-routes';

const origin='https://coinparadis.com';
const routes=[
  'home','venue','restaurant','beauty','experiences','contact','wellness','stays','music','upcoming',
  'treatment','spa','nights','piano','singing','enquiry','studio','vehicles','quote','legal','privacy','terms','cookies',
] as const satisfies readonly ShellRoute[];

export default function sitemap():MetadataRoute.Sitemap {
  const pairs=routes.map(route=>[shellPath('fr',route),shellPath('en',route)]);
  for(const kind of ['treatment','spa'] as const) {
    for(const item of catalogue(kind))pairs.push([treatmentPath('fr',kind,item.slug),treatmentPath('en',kind,item.slug)]);
  }
  return pairs.flatMap(([fr,en])=>{
    const languages={fr:origin+fr,en:origin+en,'x-default':origin+fr};
    return [languages.fr,languages.en].map(url=>({url,alternates:{languages}}));
  });
}
