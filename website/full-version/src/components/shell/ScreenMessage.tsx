import type {ReactNode} from 'react';
import {ActionLink} from '@/components/controls/actions';
import styles from '@/app/[locale]/smoke.module.css';

// Server-safe so the not-found boundary ships no client code. The error
// boundary passes its own client retry button in.
export function ScreenMessage({kind,french,retry,bare}: {kind:'missing'|'error';french:boolean;retry?:ReactNode;bare?:boolean}) {
  const Main=bare?Bare:MessageMain;
  const missing=kind==='missing';
  const title=missing?(french?'Page introuvable':'Page not found'):(french?'La page n’a pas pu s’afficher':'This page could not load');
  return <Main>
    <div lang={french?'fr':'en'}><p className="cp-eyebrow">Le Coin Paradis</p><h1 className="cp-display-l">{title}</h1></div>
    <div className={styles.actions}>
      {retry}
      <ActionLink kind={retry?'outline':'primary'} href={french?'/fr':'/en'}>{french?'Retour à l’accueil':'Back to home'}</ActionLink>
    </div>
  </Main>;
}

export function MessageMain({children}: {children:ReactNode}) {
  return <main id="main-content" tabIndex={-1} className={styles.fixture}>{children}</main>;
}

function Bare({children}: {children:ReactNode}) {
  return <>{children}</>;
}
