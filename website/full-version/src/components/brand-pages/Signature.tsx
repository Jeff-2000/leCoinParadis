import type {CSSProperties} from 'react';
import s from './signature.module.css';

/**
 * The signature word of a page. Purely decorative: the readable title carries the meaning.
 * Letters rise one by one on arrival, then the whole word drifts with the scroll.
 */
export function Signature({word,kind='hero'}: {word:string; kind?:'home'|'hero'|'intro'|'band'|'closing'}) {
  return <span className={s.word} data-kind={kind} aria-hidden="true" style={{'--letters':word.length} as CSSProperties}>
    <span className={s.track}>{[...word].map((letter,i)=>
      <span key={i} className={s.letter} style={{'--i':i} as CSSProperties}>{letter}</span>)}</span>
  </span>;
}
