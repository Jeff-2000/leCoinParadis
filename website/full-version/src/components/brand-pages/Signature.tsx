import type {CSSProperties} from 'react';
import s from './signature.module.css';

export type SignatureKind='home'|'hero'|'intro'|'band'|'section';

/**
 * The page word, as a faint watermark behind the content (Pass 2, 112:2).
 * Purely decorative: the readable title carries the meaning. Each letter rises from
 * its baseline in turn as the word scrolls into view, and sinks back on the way up.
 * Without JavaScript or with reduced motion the word is simply there.
 */
export function Signature({word,kind='hero'}: {word:string; kind?:SignatureKind}) {
  return <span className={s.word} data-kind={kind} data-watermark aria-hidden="true" style={{'--n':word.length} as CSSProperties}>
    {/* Letters are drawn by CSS from data-letter: decoration, not text, for assistive technology and checkers. */}
    {[...word].map((letter,i)=><span key={i} className={s.letter} style={{'--i':i} as CSSProperties}><span data-letter={letter}/></span>)}
  </span>;
}
