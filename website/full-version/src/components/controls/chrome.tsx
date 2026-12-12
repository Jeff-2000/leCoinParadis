import type {ReactNode} from 'react';
import type {Locale} from '@/i18n/locales';
import {Icon} from '@/components/Icon';
import {Brand} from './Brand';
import {copy} from './labels';
import s from './controls.module.css';

export function HeaderBrand({home,label}:{home:string;label:string}) {
  return <a href={home} className={'cp-label '+s.wordmark} aria-label={label}>
    <span className={s.full}><Brand/></span><span className={s.mark}><Brand mark/></span>
    <span className={s.brandText}>{label}</span>
  </a>;
}

export function SocialLink({icon,label,href,footer=false,labeled=false}:{
  icon:string; label:string; href?:string; footer?:boolean; labeled?:boolean;
}) {
  const inner=<><Icon name={icon}/>{labeled && label}</>;
  const common={className:'cp-label '+s.social,'data-footer':footer,'data-labeled':labeled,'aria-label':label};
  return href ? <a href={href} {...common}>{inner}</a> :
    <span role="link" aria-disabled="true" {...common}>{inner}</span>;
}

export function DesignerCredit({locale, profiles={}}:{locale:Locale; profiles?:Partial<Record<string,string>>}) {
  return <div className={s.credit}>
    <p className="cp-small">{copy(locale)('t/072')} <strong>Jeff Pierre</strong> · Full-Stack Systems Architect</p>
    <div className={s.networks}>{['Globe','GitHub','Facebook','LinkedIn','X'].map(network=>
      <SocialLink key={network} icon={network.toLowerCase()} label={network} href={profiles[network]} footer/>)}</div>
  </div>;
}

export function FooterHours({locale, rows, note}:{locale:Locale; rows:[string,string][]; note?:string}) {
  return <div className={s.hours}>
    <p className="cp-eyebrow">{copy(locale)('t/166')}</p>
    <dl className="cp-body">{rows.map(([period,hours])=>
      <div key={period}><dt>{period}</dt><dd>{hours}</dd></div>)}</dl>
    {note && <p className="cp-small"><Icon name="shirt" size={16}/>{note}</p>}
  </div>;
}

export function FooterFrame({slogan,exploreTitle,visitTitle,links,legal,visit,booking,hours,credit,notice,language,compact}:{
  slogan:string;exploreTitle:string;visitTitle:string;links:ReactNode;legal:ReactNode;visit:ReactNode;
  booking:ReactNode;hours:ReactNode;credit:ReactNode;notice:ReactNode;language:ReactNode;compact:boolean;
}) {
  return <div className={s.container}>
    <div className={s.footer} data-compact={compact}>
      <div className={s.statement}>
        <div><Brand/><p className="cp-display-l">{slogan}</p></div>
        <div className={s.row}>{booking}</div>
      </div>
      <div className={s.columns}>
        <div><p className="cp-eyebrow">{exploreTitle}</p>{links}</div>
        <div><p className="cp-eyebrow">{visitTitle}</p>{visit}</div>
        {hours}
      </div>
      <div className={s.legal}>
        <span className="cp-small">{notice}</span><div className={s.row}>{legal}</div>
        {language}
      </div>
      {credit}
    </div>
  </div>;
}
