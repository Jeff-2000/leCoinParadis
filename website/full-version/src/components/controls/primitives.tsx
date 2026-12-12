'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import s from './controls.module.css';

type Action = ComponentProps<'button'>;
type Anchor = ComponentProps<'a'> & {href: string};
type Input = ComponentProps<'input'> & {label: string};
const cx = (...values: (string | undefined)[]) => values.filter(Boolean).join(' ');

export function Button({kind = 'primary', loading, children, disabled, className, ...props}: Action & {
  kind?: 'primary' | 'secondary' | 'outline' | 'glass'; loading?: boolean;
}) {
  return <button type="button" {...props} className={cx('cp-label', s.button, s[kind], className)}
    disabled={disabled || loading} aria-busy={loading}>
    {loading && <span aria-hidden className={s.spinner} />}{children}
  </button>;
}

export function Link({children, icon = 'arrow-right', tone = 'page', className, ...props}: Anchor & {
  icon?: string | null; tone?: 'page' | 'footer';
}) {
  return <a {...props} className={cx('cp-label', s.link, className)} data-tone={tone}>
    {children}{icon && <Icon name={icon}/>}
  </a>;
}

export function NavLink({active, className, ...props}: Anchor & {active?: boolean}) {
  return <a {...props} aria-current={active ? 'page' : undefined} className={cx('cp-label', s.navLink, className)}/>;
}

export function IconButton({name, label, surface = 'plain', className, ...props}: Action & {
  name: string; label: string; surface?: 'glass'|'plain'|'inverse';
}) {
  return <button type="button" {...props} aria-label={label} className={cx(s.iconButton, s[surface], className)}>
    <Icon name={name}/>
  </button>;
}

const glyph = {open:'clock', info:'info', sample:'info', generated:'sparkle', soon:'hourglass', selected:'check-circle'};
export function Chip({tone = 'info', children}: {tone?: keyof typeof glyph; children: ReactNode}) {
  return <span className={cx(s.chip, 'cp-small')} data-tone={tone}>
    <Icon name={glyph[tone]} size={16}/>{children}
  </span>;
}

export function FilterChip({children, count, selected, className, ...props}: Action & {count?: number; selected: boolean}) {
  return <button type="button" {...props} className={cx('cp-label', s.filter, className)} aria-pressed={selected}>
    {children}{count !== undefined && <span className="cp-small">{count}</span>}
  </button>;
}

export function Tab({selected, className, ...props}: Action & {selected: boolean}) {
  return <button type="button" role="tab" {...props} className={cx('cp-label', s.tab, className)}
    tabIndex={selected ? 0 : -1} aria-selected={selected}/>;
}

/** Arrow navigation with automatic activation, plus Home and End. */
export function Tabs({label, items, index, onSelect}: {
  label:string; items: {title:string; content:ReactNode}[]; index:number; onSelect:(index:number)=>void;
}) {
  const id = useId();
  return <div>
    <div role="tablist" aria-label={label} className={s.row} onKeyDown={event=>{
      const count = items.length;
      const next = ({ArrowRight:(index+1)%count, ArrowLeft:(index+count-1)%count, Home:0, End:count-1} as Record<string,number>)[event.key];
      if(typeof next !== 'number') return;
      event.preventDefault();
      onSelect(next);
      event.currentTarget.querySelectorAll('button')[next]?.focus();
    }}>
      {items.map(({title}, i) => <Tab id={id+'-tab-'+i} key={i} selected={i===index} aria-controls={id+'-panel-'+i}
        onClick={()=>onSelect(i)}>{title}</Tab>)}
    </div>
    {items.map(({content}, i)=><div key={i} tabIndex={0} role="tabpanel" id={id+'-panel-'+i}
      aria-labelledby={id+'-tab-'+i} hidden={i!==index}>{content}</div>)}
  </div>;
}

export function Field({label, hint, error, className, id, ...props}: Input & {hint?: string; error?: string}) {
  const generated = useId();
  const control = id ?? generated;
  return <div className={s.field}>
    <label className="cp-label" htmlFor={control}>{label}</label>
    <input {...props} id={control} className={cx('cp-body', className)} aria-invalid={!!error}
      aria-describedby={error || hint ? control+'-help' : props['aria-describedby']}/>
    {(error || hint) && <div id={control+'-help'} className="cp-small" role={error ? 'alert' : undefined}>
      {error && <Icon name="alert" size={16}/>} {error || hint}
    </div>}
  </div>;
}

export function SearchField({label, className, ...props}: Input) {
  return <label className={s.search}>
    <Icon name="search"/>
    <input type="search" placeholder={label} {...props} aria-label={label} className={cx('cp-body', className)}/>
  </label>;
}
