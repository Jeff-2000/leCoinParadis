import type {Locale} from '@/i18n/locales';
import type {ReactNode} from 'react';
import {HeaderBrand} from '@/components/controls/chrome';
import {Brand} from '@/components/controls/Brand';
import {ActionLink,NavLink} from '@/components/controls/actions';
import {Icon} from '@/components/Icon';
import {accountPath} from '@/i18n/account-routes';
import {copy,type Label} from '@/components/controls/labels';
import chrome from '@/components/controls/controls.module.css';
import styles from './shell.module.css';

const modes=[
  {key:'system',icon:'monitor',label:'t/303'},
  {key:'light',icon:'sun',label:'t/062'},
  {key:'dark',icon:'moon',label:'t/295'},
] as const;
const languages=[['fr','Français'],['en','English']] as const;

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

/**
 * One native dialog per control. From 600px the shell script opens it in place, as a
 * dropdown under its trigger. Below that width the same element is a modal sheet.
 * Without scripting every trigger is an ordinary link.
 */
export function ShellHeader({locale,home,links,languageHref,bookingHref,glass,booking,visit,choices}:Props) {
  const t=copy(locale);
  const fr=locale==='fr';
  const theme=fr?'Thème':'Theme';
  const language=fr?'Langue':'Language';
  const bookings=t('t/490');
  const bookingOptions=[
    {view:'signIn',icon:'user',title:fr?'Se connecter':'Sign in',note:fr?'Lien par e-mail, sans mot de passe':'Email link, no password'},
    {view:'guest',icon:'ticket',title:fr?'Retrouver une réservation':'Find a booking',note:fr?'Référence et e-mail':'Booking reference and email'},
    {view:'lessons',icon:'piano',title:fr?'Mes cours':'My lessons',note:fr?'Séances et crédits':'Sessions and credits'},
  ] as const;
  const bookingLinks=<div className={[styles.choices,styles.bookingLinks].join(' ')}>{bookingOptions.map(({view,icon,title,note})=>
    <a key={view} href={accountPath(locale,view)}>
      <span className={styles.choiceIcon}><Icon name={icon} size={20}/></span>
      <span><span className="cp-body-strong">{title}</span><span className="cp-small">{note}</span></span>
      <Icon name="arrow-right" size={18}/>
    </a>)}</div>;
  const close=<button className={chrome.iconButton} type="button" data-dialog-close aria-label={t('t/447')}><Icon name="close"/></button>;
  const modeButtons=(check:boolean)=>modes.map(mode=><button key={mode.key} type="button" className="cp-label"
    data-shell-mode={mode.key} aria-pressed={mode.key==='system'} suppressHydrationWarning>
    <Icon name={mode.icon} size={18}/>{t(mode.label)}{check && <Icon name="check" size={18}/>}
  </button>);
  return <div className={chrome.container}>
    <div className={chrome.header} data-surface={glass?'glass':'solid'}>
      <div className={chrome.bar}>
        <HeaderBrand home={home} label={t('t/597')}/>
        <nav className={chrome.desktop} aria-label={fr?'Navigation principale':'Main navigation'}>
          {links.filter(({label})=>label!=='t/013').map(link=>link.label==='t/490'?
            <div key={link.href} className={styles.anchor}>
              <NavLink href={link.href} active={link.active} data-shell-dialog="bookings-dialog" data-bookings-trigger
                aria-controls="bookings-dialog" aria-expanded={false} aria-haspopup="dialog" suppressHydrationWarning>
                {bookings}<Icon name="chevron-down" size={14}/>
              </NavLink>
              <dialog id="bookings-dialog" data-panel className={[styles.panel,styles.chooser,styles.bookingsPanel].join(' ')} aria-label={bookings}>
                <p className="cp-eyebrow">{fr?'Votre espace':'Your account'}</p>
                {bookingLinks}
              </dialog>
            </div>:<NavLink key={link.href} {...link}>{t(link.label)}</NavLink>)}
        </nav>
        <div className={chrome.actions}>
          <div className={[chrome.full,styles.anchor].join(' ')}>
            <a className={'cp-label '+chrome.lang} href={languageHref} hrefLang={fr?'en':'fr'} data-shell-language
              data-shell-dialog="language-dialog" aria-haspopup="dialog" aria-label={locale.toUpperCase()+' · '+language}>
              <Icon name="globe" size={18}/>{locale.toUpperCase()}<Icon name="chevron-down" size={16}/>
            </a>
            <dialog id="language-dialog" data-panel className={[styles.panel,styles.options].join(' ')} aria-label={language}>
              {languages.map(([key,name])=>key===locale?
                <span key={key} className="cp-label" lang={key} aria-current="true">
                  <span className="cp-eyebrow">{key}</span>{name}<Icon name="check" size={18}/>
                </span>:
                <a key={key} className="cp-label" lang={key} hrefLang={key} href={languageHref} data-shell-language>
                  <span className="cp-eyebrow">{key}</span>{name}<Icon name="check" size={18}/>
                </a>)}
            </dialog>
          </div>
          <div className={[styles.themeTool,styles.anchor].join(' ')}>
            <button type="button" className={'cp-label '+chrome.trigger} data-shell-dialog="appearance-dialog" aria-haspopup="dialog">
              {modes.map(mode=><span key={mode.key} className={styles.modeLabel} data-appearance-label={mode.key}>
                <Icon name={mode.icon} size={18}/><span>{t(mode.label)}</span>
              </span>)}<Icon name="chevron-down" size={16}/>
            </button>
            <dialog id="appearance-dialog" data-panel className={[styles.panel,styles.options].join(' ')} aria-label={theme}>
              {modeButtons(true)}
            </dialog>
          </div>
          <div className={styles.anchor}>
            <ActionLink href={bookingHref} data-shell-dialog="book-dialog" aria-haspopup="dialog">
              {t('t/279')}<span className={chrome.full}><Icon name="chevron-down" size={20}/></span>
            </ActionLink>
            <dialog id="book-dialog" data-panel className={[styles.panel,styles.chooser].join(' ')} aria-labelledby="book-dialog-title" data-book-chooser>
              <div className={styles.chooserTop}>
                <h2 id="book-dialog-title" className="cp-heading-3">{fr?'Que souhaitez-vous réserver ?':'What would you like to book?'}</h2>
                {close}
              </div>
              {choices}
            </dialog>
          </div>
          <div className={[chrome.burger,styles.anchor].join(' ')}>
            <a href="#navigation" aria-label="Menu" className={chrome.iconButton}
              data-shell-dialog="mobile-dialog" aria-haspopup="dialog"><Icon name="menu"/></a>
            <dialog id="mobile-dialog" data-panel className={[styles.panel,styles.menuPanel].join(' ')} aria-label="Menu">
              <div className={chrome.top+' '+styles.sheetTop}>
                <a className={'cp-label '+chrome.wordmark} href={home}><Brand mark/>{t('t/597')}</a>
                {close}
              </div>
              <nav className={chrome.pages} aria-label={fr?'Navigation mobile':'Mobile navigation'}>
                {links.map(link=>link.label==='t/490'?
                  <div key={link.href} className={styles.mobileBookings}>
                    <a className="cp-heading-3" href={link.href} aria-current={link.active?'page':undefined} data-bookings-fallback>
                      {bookings}<Icon name={link.active?'minus':'chevron-right'} size={20}/>
                    </a>
                    <details data-bookings-details data-current={link.active||undefined} hidden suppressHydrationWarning>
                      <summary className="cp-heading-3">{bookings}<Icon name="chevron-down" size={18}/></summary>
                      {bookingLinks}
                    </details>
                  </div>:
                  <a key={link.href} className="cp-heading-3" href={link.href} aria-current={link.active?'page':undefined}>
                    {t(link.label)}<Icon name={link.active?'minus':'chevron-right'} size={20}/>
                  </a>)}
              </nav>
              <div className={styles.menuAside}>
                {booking}{visit}
                <div className={styles.sheetTools}>
                  <ShellLanguage locale={locale} href={languageHref}/>
                  <div role="group" className={chrome.appearance} aria-label={theme}>{modeButtons(false)}</div>
                </div>
              </div>
            </dialog>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
