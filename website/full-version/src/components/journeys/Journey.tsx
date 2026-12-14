import type {ReactNode} from 'react';
import {Icon,type IconName} from '@/components/Icon';
import {Visual} from '@/components/brand-pages/editorial';
import type {EditorialImage} from '@/components/brand-pages/content';
import b from '@/components/booking/booking.module.css';
import s from './journeys.module.css';

// Édition 08 transactional layout: editorial intro on the left, choice cards on the right.
export function JourneyLayout({eyebrow,title,lead,image,aside,children,headingId}:{
  eyebrow:string;title:string;lead?:ReactNode;image?:EditorialImage;aside?:ReactNode;children:ReactNode;headingId?:string;
}) {
  return <div className={s.grid}>
    <div className={s.intro}>
      <span className="cp-eyebrow">{eyebrow}</span>
      <h1 className="cp-display-l" id={headingId}>{title}</h1>
      {lead && <div className={'cp-body '+s.lead}>{lead}</div>}
      {image && <Visual image={image}/>}
      {aside}
    </div>
    <div className={s.stack}>{children}</div>
  </div>;
}

type ChoiceBody={icon:IconName;eyebrow?:string;title:ReactNode;detail?:ReactNode;current?:boolean};
function Body({icon,eyebrow,title,detail}:ChoiceBody) {
  return <>
    <span className={b.disk}><Icon name={icon}/></span>
    <span className={b.details}>
      {/* The brand eyebrow is decoration; screen readers start with the action. */}
      {eyebrow && <span className="cp-eyebrow" aria-hidden={eyebrow==='Le Coin Paradis'||undefined}>{eyebrow}</span>}
      <span className="cp-heading-3">{title}</span>
      {detail && <span className="cp-small">{detail}</span>}
    </span>
    <Icon name="arrow-right"/>
  </>;
}

// Master 434:1199 as an ordinary link. Works without JavaScript.
export function ChoiceLink({href,label,...body}:ChoiceBody & {href:string;label?:string}) {
  return <a className={b.choice+' '+s.choice} href={href} aria-current={body.current?'true':undefined} aria-label={label}>
    <Body {...body}/></a>;
}

// The same card as a native submit button inside a form.
export function ChoiceSubmit({name='intent',value,disabled,...body}:ChoiceBody & {name?:string;value:string;disabled?:boolean}) {
  return <button type="submit" className={b.choice+' '+s.choice} name={name} value={value} disabled={disabled}>
    <Body {...body}/></button>;
}

export function Notice({tone='info',title,children,id,focus}:{
  tone?:'info'|'warning'|'error'|'success';title:string;children?:ReactNode;id?:string;focus?:boolean;
}) {
  return <div className={b.panel+' '+s.notice} data-tone={tone} role={tone==='error'||tone==='warning'?'alert':'status'}
    id={id} tabIndex={focus?-1:undefined} autoFocus={focus}>
    <Icon name={tone==='success'?'check-circle':tone==='info'?'info':'alert'}/>
    <div><strong className="cp-body-strong">{title}</strong>{children && <div className="cp-small">{children}</div>}</div>
  </div>;
}

export function Facts({rows}:{rows:{label:string;value:ReactNode;icon?:IconName}[]}) {
  return <dl className={s.facts}>{rows.map((row,i)=><div key={i}>
    <dt className="cp-eyebrow">{row.icon && <span className={b.disk+' '+s.factDisk}><Icon name={row.icon} size={18}/></span>}{row.label}</dt>
    <dd className="cp-body">{row.value}</dd>
  </div>)}</dl>;
}

export function Panel({title,children,id}:{title?:string;children:ReactNode;id?:string}) {
  return <section className={b.panel+' '+s.panel} id={id} aria-label={title}>
    {title && <h2 className="cp-eyebrow">{title}</h2>}
    {children}
  </section>;
}

export function SampleBadge({detail}:{detail?:string}) {
  return <p className={'cp-small '+s.sample}>Données fictives / Sample data{detail?<><br/>{detail}</>:null}
</p>;
}
