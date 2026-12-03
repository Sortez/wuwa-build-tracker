import type { CSSProperties } from 'react';
import { elementClass } from '../lib/format';
import type { ElementName } from '../types';

/**
 * Official element glyph from public/elements/<element>.webp (white on
 * transparent), used as a CSS mask so it takes the element color.
 */
export default function ElementIcon({ element }: { element: ElementName }) {
  const style = {
    '--el-icon': `url(/elements/${element.toLowerCase()}.webp)`,
  } as CSSProperties;
  return (
    <span
      className={`element-icon ${elementClass(element)}`}
      style={style}
      aria-hidden="true"
    />
  );
}
