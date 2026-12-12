'use client';

import {usePathname} from 'next/navigation';
import {ActionLink,Button} from '@/components/controls/primitives';
import styles from '@/app/[locale]/smoke.module.css';

export function ScreenMessage({kind,retry}: {kind:'missing'|'error';retry?:()=>void}) {
  const french=!/^\/en(?:\/|$)/.test(usePathname());
  const missing=kind==='missing';
  const title=missing?(french?'Page introuvable':'Page not found'):(french?'La page n’a pas pu s’afficher':'This page could not load');
  return <main id="main-content" tabIndex={-1} className={styles.fixture}>
    <div><p className="cp-eyebrow">Le Coin Paradis</p><h1 className="cp-display-l">{title}</h1></div>
    <div className={styles.actions}>
      {retry && <Button onClick={retry}>{french?'Réessayer':'Try again'}</Button>}
      <ActionLink kind={retry?'outline':'primary'} href={french?'/fr':'/en'}>{french?'Retour à l’accueil':'Back to home'}</ActionLink>
    </div>
  </main>;
}
