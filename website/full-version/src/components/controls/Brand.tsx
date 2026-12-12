/* eslint-disable @next/next/no-img-element -- The approved lockups are local, unoptimized assets with fixed dimensions. */
import light from './logo-light.png';
import dark from './logo-dark.png';
import symbol from './logo-mark.svg';
import styles from './brand.module.css';

/** 77:114. A linked logo needs the outer 44px interactive area from Header. */
export function Brand({mark = false, compact = false}: {mark?: boolean; compact?: boolean}) {
  return (
    <span className={styles.brand} data-compact={compact} role="img" aria-label="Le Coin Paradis">
      {!mark && <span className={styles.full}>
        <img src={light.src} alt="" width={light.width} height={light.height} className={styles.light} />
        <img src={dark.src} alt="" width={dark.width} height={dark.height} className={styles.dark} />
      </span>}
      {(mark || compact) && <img src={symbol.src} width={32} height={32} alt="" className={mark ? styles.mark : styles.mobile} />}
    </span>
  );
}
