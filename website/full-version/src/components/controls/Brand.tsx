import Image from 'next/image';
import light from './logo-light.png';
import dark from './logo-dark.png';
import symbol from './logo-mark.svg';
import styles from './brand.module.css';

/** 77:114. A linked logo needs the outer 44px interactive area from Header. */
export function Brand({mark = false, compact = false}: {mark?: boolean; compact?: boolean}) {
  return (
    <span className={styles.brand} data-compact={compact} role="img" aria-label="Le Coin Paradis">
      {!mark && <span className={styles.full}>
        <Image src={light} alt="" unoptimized className={styles.light} />
        <Image src={dark} alt="" unoptimized className={styles.dark} />
      </span>}
      {(mark || compact) && <Image src={symbol} width={32} height={32} alt="" unoptimized className={mark ? styles.mark : styles.mobile} />}
    </span>
  );
}
