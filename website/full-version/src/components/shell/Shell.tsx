import type {Locale} from '@/i18n/locales';
import {bookingRoutes,headerRoutes,legalRoutes,shellPath,shellRoutes,type ShellRoute} from '@/i18n/shell-routes';
import {FooterFrame,FooterHours,DesignerCredit} from '@/components/controls/chrome';
import {ActionLink,Link} from '@/components/controls/actions';
import {copy} from '@/components/controls/labels';
import {Icon} from '@/components/Icon';
import {venueShell,venueSocials} from '@/config/venue-shell';
import {ShellHeader,ShellLanguage} from './ShellHeader';
import styles from './shell.module.css';

export function Shell({locale,route,children,languageHref}: {locale:Locale; route?:ShellRoute; children:React.ReactNode; languageHref?:string}) {
  const other=locale==='fr' ? 'en' : 'fr';
  const t=copy(locale);
  const french=locale==='fr';
  const links=headerRoutes.map(key=>({label:shellRoutes[key].label,href:shellPath(locale,key),active:key===route}));
  const legal=legalRoutes.map(key=>({label:shellRoutes[key].label,href:shellPath(locale,key)}));
  const shared={locale,languageHref:languageHref??shellPath(other,route??'home')};
  const actions=bookingRoutes.slice(0,2).map((key,i)=>
    <ActionLink key={key} href={shellPath(locale,key)} kind={(['primary','secondary'] as const)[i]}>
      {t(shellRoutes[key].label)}
    </ActionLink>);
  // Choice rows after master 434:1199. Each one is an ordinary link.
  const choices=[
    {icon:'utensils',key:'table',title:t('t/282'),note:french?'Date, heure et nombre de convives':'Date, time and party size'},
    {icon:'scissors',key:'treatment',title:t('t/057'),note:french?'Coiffure, esthétique et onglerie':'Hair, beauty and nails'},
    {icon:'message',key:'contact',title:french?'Autre demande':'Other request',note:french?'Bien-être, séjour, cours ou événement':'Wellness, stays, lessons or an event'},
  ] as const;
  const hours=<FooterHours locale={locale} rows={venueShell.hours.map(([days,hour])=>[t(days),t(hour)])} note={t(venueShell.dressCode)}/>;
  const visit=<div className={styles.visit}>
    <p className="cp-small">{t('t/480')}</p>
    <Link href={venueShell.directionsHref} icon="arrow-up-right">{t('t/363')}</Link>
    <Link href={venueShell.phoneHref} aria-label={t('t/032')+' · '+venueShell.phone} icon="phone">{venueShell.phone}</Link>
  </div>;
  return <>
    <a href="#main-content" className={'cp-label '+styles.skip}>{french?'Aller au contenu':'Skip to content'}</a>
    <header data-shell-header className={styles.shellHeader} suppressHydrationWarning>
      <ShellHeader {...shared} home={shellPath(locale,'home')} links={links} bookingHref={shellPath(locale,'book')}
        glass={route==='home'} booking={<div className={styles.menuActions}>{actions}</div>} visit={visit}
        choices={<div className={styles.choices}>{choices.map(choice=>
          <a key={choice.key} href={shellPath(locale,choice.key)}>
            <span className={styles.choiceIcon}><Icon name={choice.icon} size={20}/></span>
            <span><span className="cp-body-strong">{choice.title}</span><span className="cp-small">{choice.note}</span></span>
            <Icon name="arrow-right" size={20}/>
          </a>)}</div>}/>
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
        visit={<>{visit}<div className={styles.venueSocial}>
          <p className="cp-small">{french?'Réseaux sociaux du lieu':'Venue social channels'}</p>
          <ul>{venueSocials.map(({icon,label,href})=><li key={icon}>
            {href ? <a href={href} aria-label={label}><Icon name={icon} size={19}/></a> :
              <span><Icon name={icon} size={19} label={label}/></span>}
          </li>)}</ul>
          {venueSocials.some(channel=>!channel.href)&&<p className="cp-small">{french?'Liens officiels à venir':'Official links coming soon'}</p>}
        </div></>} language={<ShellLanguage locale={locale} href={shared.languageHref}/>}
        booking={<><ActionLink kind="secondary" href={shellPath(locale,'table')}>{t('t/282')}</ActionLink>
          <ActionLink kind="outline" href={shellPath(locale,'treatment')}>{t('t/057')}</ActionLink></>}
        hours={hours} credit={<DesignerCredit locale={locale}/>}
        notice="© 2026 Le Coin Paradis" compact={usesCompactFooter(route)}/>
      {!usesCompactFooter(route) && <Slogan text={french?'Au Coin Paradis, vivez l’Exceptionnel\u202f!':'At Le Coin Paradis, live the Exceptional!'}/>}
    </footer>
  </>;
}

/** The footer watermark: the house line, travelling endlessly from left to right. Decorative. */
function Slogan({text}: {text:string}) {
  const run=<span>{[0,1,2].map(i=><span key={i} data-text={text}><span className={styles.sloganStar}/></span>)}</span>;
  return <div className={styles.slogan} aria-hidden="true"><div className={styles.sloganTrack}>{run}{run}</div></div>;
}

function usesCompactFooter(route?: ShellRoute) {
  return route==='book'||route==='table'||route==='treatment'||route==='bookings';
}
