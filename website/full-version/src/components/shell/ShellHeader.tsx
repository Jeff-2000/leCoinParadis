import type {Locale} from '@/i18n/locales';
import type {ReactNode} from 'react';
import {HeaderBrand} from '@/components/controls/chrome';
import {Brand} from '@/components/controls/Brand';
import {ActionLink,NavLink} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {copy,type Label} from '@/components/controls/labels';
import chrome from '@/components/controls/controls.module.css';
import styles from './shell.module.css';

const modes=[
  {key:'system',icon:'monitor',label:'t/303'},
  {key:'light',icon:'sun',label:'t/062'},
  {key:'dark',icon:'moon',label:'t/295'},
] as const;

export function ShellLanguage({locale,href}:{locale:Locale;href:string}) {
  return <a className={'cp-label '+chrome.lang} href={href} data-shell-language
    hrefLang={locale==='fr'?'en':'fr'} aria-label={locale==='fr'?'FR / EN · English':'FR / EN · Français'}>
    <Icon name="globe" size={18}/>
    <span data-current={locale==='fr'}>FR</span> / <span data-current={locale==='en'}>EN</span>
  </a>;
}

export type ShellDestination = {label:Label;href:string;active?:boolean};
type Props = {
  locale:Locale;home:string;links:ShellDestination[];languageHref:string;bookingHref:string;
  glass:boolean;visit:ReactNode;booking:ReactNode;choices:ReactNode;
};

export function ShellHeader({locale,home,links,languageHref,bookingHref,glass,booking,visit,choices}:Props) {
  const t=copy(locale);
  const fr=locale==='fr';
  const theme=fr?'Thème':'Theme';
  const language=<ShellLanguage locale={locale} href={languageHref}/>;
  const appearance=<div role="group" className={chrome.appearance} aria-label={theme}>
    {modes.map(mode=><button key={mode.key} type="button" className="cp-label"
      data-shell-mode={mode.key} aria-pressed={mode.key==='system'} suppressHydrationWarning>
      <Icon name={mode.icon} size={18}/>{t(mode.label)}
    </button>)}
  </div>;
  const close=<button className={chrome.iconButton} type="button" data-dialog-close aria-label={t('t/447')}><Icon name="close"/></button>;
  return <div className={chrome.container}>
    <div className={chrome.header} data-surface={glass?'glass':'solid'}>
      <div className={chrome.bar}>
        <HeaderBrand home={home} label={t('t/597')}/>
        <nav className={chrome.desktop} aria-label={fr?'Navigation principale':'Main navigation'}>
          {links.filter(({label})=>label!=='t/013').map(link=><NavLink key={link.href} {...link}>{t(link.label)}</NavLink>)}
        </nav>
        <div className={chrome.actions}>
          <div className={chrome.full}>{language}</div>
          <div className={chrome.desktop}>
            <button type="button" className={'cp-label '+chrome.trigger} data-shell-dialog="appearance-dialog" aria-haspopup="dialog">
              {modes.map(mode=><span key={mode.key} className={styles.modeLabel} data-appearance-label={mode.key}>
                <Icon name={mode.icon} size={18}/>{t(mode.label)}
              </span>)}<Icon name="chevron-down" size={16}/>
            </button>
          </div>
          <ActionLink href={bookingHref} data-shell-dialog="book-dialog" aria-haspopup="dialog">
            {t('t/279')}<span className={chrome.full}><Icon name="chevron-down"/></span>
          </ActionLink>
          <div className={chrome.burger}>
            <a href="#navigation" aria-label="Menu" className={chrome.iconButton}
              data-shell-dialog="mobile-dialog" aria-haspopup="dialog"><Icon name="menu"/></a>
          </div>
        </div>
      </div>
    </div>
    <dialog id="mobile-dialog" className={chrome.dialog+' '+styles.mobileDialog} aria-label="Menu">
      <div className={chrome.menu}>
        <div className={chrome.top}>
          <a className={'cp-label '+chrome.wordmark} href={home}><Brand mark/>{t('t/597')}</a>
          {close}
        </div>
        <nav className={chrome.pages} aria-label={fr?'Navigation mobile':'Mobile navigation'}>
          {links.map(link=><a key={link.href} className="cp-heading-2" href={link.href} aria-current={link.active?'page':undefined}>
            {t(link.label)}<Icon name={link.active?'minus':'chevron-right'}/>
          </a>)}
        </nav>
        {booking}{visit}
        <div className={chrome.stack}>{language}{appearance}</div>
      </div>
    </dialog>
    <dialog id="appearance-dialog" className={chrome.dialog} aria-label={theme}>
      <div className={chrome.top}><span className="cp-heading-3">{theme}</span>{close}</div>
      {appearance}
    </dialog>
    <dialog id="book-dialog" className={styles.chooser} aria-labelledby="book-dialog-title" data-book-chooser>
      <div className={styles.chooserTop}>
        <h2 id="book-dialog-title" className="cp-heading-2">{fr?'Que souhaitez-vous réserver ?':'What would you like to book?'}</h2>
        {close}
      </div>
      <p className="cp-small">{fr?'Choisissez le service qui vous intéresse.':'Choose the service you’re interested in.'}</p>
      {choices}
    </dialog>
  </div>;
}
