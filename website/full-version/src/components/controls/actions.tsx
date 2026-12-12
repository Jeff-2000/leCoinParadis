import type {ComponentProps} from 'react';
import {Icon} from '@/components/Icon';
import s from './controls.module.css';

type Anchor=ComponentProps<'a'> & {href:string};
type ButtonKind='primary'|'secondary'|'outline'|'glass';
const cx=(...values:(string|undefined)[])=>values.filter(Boolean).join(' ');

export function ActionLink({kind = 'primary', className, ...props}: Anchor & {kind?: ButtonKind}) {
  return <a {...props} className={cx('cp-label', s.button, s[kind], className)}/>;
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
