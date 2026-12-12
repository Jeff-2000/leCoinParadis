'use client';

import { useRef, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import type { Locale } from '@/i18n/locales';
import {HeaderBrand,FooterFrame} from './chrome';
import { Brand } from './Brand';
import { Button, Link, NavLink, IconButton } from './primitives';
import { copy, type Label } from './labels';
import s from './controls.module.css';

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog.querySelector<HTMLElement>('[data-dialog-close]')?.focus();
}

export type Appearance = 'system' | 'light' | 'dark';
const modes = {
  system: {icon:'monitor', label:'t/303'},
  light: {icon:'sun', label:'t/062'},
  dark: {icon:'moon', label:'t/295'},
} as const;
type Language = {locale:Locale; onLocale:(value:Locale)=>void};
type Theme = {locale:Locale; appearance:Appearance; onAppearance:(value:Appearance)=>void};

export function LanguageSwitch({locale, onLocale}: Language) {
  return <button type="button" className={'cp-label '+s.lang} onClick={()=>onLocale(locale==='fr'?'en':'fr')}
    aria-label={locale==='fr'?'FR / EN · English':'FR / EN · Français'}>
    <Icon name="globe" size={18}/>
    <span data-current={locale==='fr'}>FR</span> / <span data-current={locale==='en'}>EN</span>
  </button>;
}

export function AppearanceSwitch({locale, appearance, onAppearance}: Theme) {
  return <div className={s.appearance} role="group" aria-label={locale==='fr'?'Thème':'Theme'}>
    {(Object.keys(modes) as Appearance[]).map(key=>
      <button className="cp-label" type="button" key={key} aria-pressed={appearance===key} onClick={()=>onAppearance(key)}>
        <Icon name={modes[key].icon} size={18}/>{copy(locale)(modes[key].label)}
      </button>)}
  </div>;
}

export function AppearanceTrigger(props: Theme) {
  const dialog=useRef<HTMLDialogElement>(null);
  const {locale,appearance}=props;
  return <>
    <button type="button" className={'cp-label '+s.trigger} aria-haspopup="dialog" onClick={()=>openDialog(dialog.current)}>
      <Icon name={modes[appearance].icon} size={18}/>{copy(locale)(modes[appearance].label)}<Icon name="chevron-down" size={16}/>
    </button>
    <dialog ref={dialog} className={s.dialog} aria-label={locale==='fr'?'Thème':'Theme'}>
      <div className={s.top}>
        <span className="cp-heading-3">{locale==='fr'?'Thème':'Theme'}</span>
        <IconButton name="close" data-dialog-close label={copy(locale)('t/447')} onClick={()=>dialog.current?.close()}/>
      </div>
      <AppearanceSwitch {...props}/>
    </dialog>
  </>;
}

export type Destination = {label:Label; href:string; active?:boolean};
export type NavigationProps = Language & Theme & {
  home:string; links:Destination[]; onBook:()=>void; visit?:ReactNode; booking?:ReactNode;
};

export function MobileMenu({onClose, ...props}:NavigationProps & {onClose?:()=>void}) {
  const {locale,links,home,booking,visit,onBook} = props;
  const t = copy(locale);
  return <div className={s.menu}>
    <div className={s.top}>
      <a className={'cp-label '+s.wordmark} href={home} onClick={onClose} aria-label={t('t/597')}><Brand mark/>{t('t/597')}</a>
      {onClose && <IconButton name="close" data-dialog-close label={t('t/447')} onClick={onClose}/>}
    </div>
    <div className={s.pages}>
      {links.map(({label,href,active})=>
        <a className="cp-body-strong" key={label} href={href} onClick={onClose} aria-current={active?'page':undefined}>
          {t(label)}{active ? <span className="cp-small">{t('t/227')}</span> : <Icon name="chevron-right"/>}
        </a>)}
    </div>
    <div className={s.stack} onClick={onClose}>{booking ?? <Button onClick={onBook}>{t('t/279')}</Button>}</div>
    <div className={s.stack} onClick={onClose}>{visit}</div>
    <div className={s.stack}><LanguageSwitch {...props}/><AppearanceSwitch {...props}/></div>
  </div>;
}

/** Container width controls the visible navigation. Routing stays with the consumer. */
export function Header({surface='solid', ...props}: NavigationProps & {surface?:'solid'|'glass'}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const {locale,links,home,onBook}=props;
  const t=copy(locale);
  return <div className={s.container}>
    <div className={s.header} data-surface={surface}>
      <div className={s.bar}>
        <HeaderBrand home={home} label={t('t/597')}/>
        <div className={s.desktop}>
          {links.filter(({label})=>label!=='t/013').map(({label,href,active})=>
            <NavLink key={label} href={href} active={active}>{t(label)}</NavLink>)}
        </div>
        <div className={s.actions}>
          <div className={s.full}><LanguageSwitch {...props}/></div>
          <div className={s.desktop}><AppearanceTrigger {...props}/></div>
          <Button onClick={onBook}>{t('t/279')}<span className={s.full}><Icon name="chevron-down"/></span></Button>
          <div className={s.burger}><IconButton name="menu" label="Menu" aria-haspopup="dialog"
            onClick={()=>openDialog(dialog.current)}/></div>
        </div>
      </div>
    </div>
    <dialog ref={dialog} aria-label="Menu" className={s.dialog}>
      <MobileMenu {...props} onClose={()=>dialog.current?.close()}/>
    </dialog>
  </div>;
}

export {SocialLink, DesignerCredit, FooterHours} from './chrome';

export function Footer({locale,onLocale,links,legal,visit,booking,hours,credit,notice,compact=true}:Language & {
  links:Destination[]; legal:Destination[]; booking:ReactNode; visit:ReactNode; hours:ReactNode;
  credit:ReactNode; notice:ReactNode; compact?:boolean;
}) {
  const t=copy(locale);
  const renderLink = ({label,href}:Destination)=><Link key={label} icon={null} tone="footer" href={href}>{t(label)}</Link>;
  return <FooterFrame slogan={t('t/522')} exploreTitle={t('t/149')} visitTitle={t('t/223')}
    links={links.map(renderLink)} legal={legal.map(renderLink)} visit={visit} hours={hours}
    booking={booking} credit={credit} notice={notice} compact={compact}
    language={<LanguageSwitch locale={locale} onLocale={onLocale}/>}/>;
}
