import type {Locale} from '@/i18n/locales';
import {bookingRoutes,headerRoutes,legalRoutes,shellPath,shellRoutes,type ShellRoute} from '@/i18n/shell-routes';
import {FooterFrame,FooterHours,DesignerCredit} from '@/components/controls/chrome';
import {ActionLink,Link} from '@/components/controls/actions';
import {copy} from '@/components/controls/labels';
import {venueShell} from '@/config/venue-shell';
import {ShellHeader,ShellLanguage} from './ShellHeader';
import styles from './shell.module.css';

export function Shell({locale,route,children}: {locale:Locale; route?:ShellRoute; children:React.ReactNode}) {
  const other=locale==='fr' ? 'en' : 'fr';
  const t=copy(locale);
  const french=locale==='fr';
  const links=headerRoutes.map(key=>({label:shellRoutes[key].label,href:shellPath(locale,key),active:key===route}));
  const legal=legalRoutes.map(key=>({label:shellRoutes[key].label,href:shellPath(locale,key)}));
  const shared={locale,languageHref:shellPath(other,route??'home')};
  const actions=(third:boolean)=>bookingRoutes.slice(0,third?3:2).map((key,i)=>
    <ActionLink key={key} href={shellPath(locale,key)} kind={(['primary','secondary','outline'] as const)[i]}>
      {i===2?(french?'Autre demande':'Other request'):t(shellRoutes[key].label)}
    </ActionLink>);
  const hours=<FooterHours locale={locale} rows={venueShell.hours.map(([days,hour])=>[t(days),t(hour)])} note={t(venueShell.dressCode)}/>;
  const visit=<div className={styles.visit}>
    <p className="cp-small">{t('t/480')}</p>
    <Link href={venueShell.directionsHref} icon="arrow-up-right">{t('t/363')}</Link>
    <Link href={venueShell.phoneHref} aria-label={t('t/032')+' · '+venueShell.phone} icon="phone">{venueShell.phone}</Link>
  </div>;
  return <>
    <a href="#main-content" className={'cp-label '+styles.skip}>{french?'Aller au contenu':'Skip to content'}</a>
    <header data-shell-header>
      <ShellHeader {...shared} home={shellPath(locale,'home')} links={links} bookingHref={shellPath(locale,'book')}
        glass={route==='home'} booking={<div className={styles.menuActions}>{actions(false)}</div>} visit={visit}
        choices={<div className={styles.chooserActions}>{actions(true)}</div>}/>
      <nav id="navigation" aria-label={french?'Navigation principale':'Main navigation'} className={styles.fallback}>
        {links.map(item=><Link key={item.label} href={item.href} aria-current={item.active?'page':undefined}>{t(item.label)}</Link>)}
        <Link href={shared.languageHref} hrefLang={other}>{french?'English':'Français'}</Link>
      </nav>
    </header>
    {children}
    <footer data-shell-footer>
      <FooterFrame slogan={t('t/522')} exploreTitle={t('t/149')} visitTitle={t('t/223')}
        links={links.slice(1,6).map(link=><Link key={link.href} href={link.href} tone="footer" icon={null}>{t(link.label)}</Link>)}
        legal={legal.map(link=><Link key={link.href} href={link.href} tone="footer" icon={null}>{t(link.label)}</Link>)}
        visit={visit} language={<ShellLanguage locale={locale} href={shared.languageHref}/>}
        booking={<><ActionLink kind="secondary" href={shellPath(locale,'table')}>{t('t/282')}</ActionLink>
          <ActionLink kind="outline" href={shellPath(locale,'treatment')}>{t('t/057')}</ActionLink></>}
        hours={hours} credit={<DesignerCredit locale={locale}/>}
        notice="© 2026 Le Coin Paradis" compact={usesCompactFooter(route)}/>
    </footer>
  </>;
}

function usesCompactFooter(route?: ShellRoute) {
  return route==='book'||route==='table'||route==='treatment'||route==='bookings';
}
