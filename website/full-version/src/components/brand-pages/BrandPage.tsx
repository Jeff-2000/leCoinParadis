import type {Locale} from '@/i18n/locales';
import type {PublicPage} from './content';
import {Contact,Experiences,Home,Upcoming} from './discovery';
import {ServicePage} from './service-pages';
import {Venue} from './venue';
import s from './brand.module.css';

export function BrandPage({locale,route}: {locale:Locale; route:PublicPage}) {
  const editorial={home:Home,experiences:Experiences,venue:Venue,upcoming:Upcoming,contact:Contact};
  const Page=route==='home'||route==='experiences'||route==='venue'||route==='upcoming'||route==='contact'
    ?editorial[route]:null;
  return <main id="main-content" tabIndex={-1} className={s.page} data-public-page={route}>
    {Page ? <Page locale={locale}/> : (
      route==='restaurant'||route==='beauty'||route==='wellness'||route==='stays'||route==='music'
        ? <ServicePage locale={locale} service={route}/> : null
    )}
  </main>;
}
