import type { ComponentPropsWithoutRef } from 'react';
import { iconIds } from './icon-names';
export type { IconName } from './icon-names';

/** The original SVG provides the alpha channel. Color follows the semantic
 * foreground, including on inverse surfaces. Label only standalone graphics. */
export function Icon({name, size = 24, label, style, ...props}: {
  name: string; size?: number; label?: string;
} & ComponentPropsWithoutRef<'span'>) {
  if (!Object.hasOwn(iconIds, name)) throw new Error('Unknown Coin Paradis icon: ' + name);
  const mask = 'url("/icons/' + name + '.svg") center / contain no-repeat';
  return <span {...props} data-icon={name} aria-hidden={label ? undefined : true}
    role={label ? 'img' : undefined} aria-label={label}
    style={{display:'inline-block', flex:'none', verticalAlign:'middle', width:size,
      height:size, backgroundColor:'currentColor', WebkitMask:mask, mask,
      // Keep the mask paint while inheriting the parent's forced foreground.
      forcedColorAdjust:'preserve-parent-color', ...style}} />;
}
