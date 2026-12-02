import type * as hb from 'harfbuzzjs';

import type { CODE_WEIGHTS, WEIGHTS } from './text.ts';

/**
 * A weight of Source Sans 3 in the repository.
 */
export type Weight = (typeof WEIGHTS)[number];

/**
 * A weight of Fira Code in the repository.
 */
export type CodeWeight = (typeof CODE_WEIGHTS)[number];

/**
 * Text set as outlines.
 */
export interface SetText {
  /**
   * The path data.
   */
  path: string;

  /**
   * The advance width of the text.
   */
  width: number;

  /**
   * The lowest point of the outlines, such as the descender of a `g`.
   */
  bottom: number;
}

/**
 * A font with the metrics the setting needs, in font units.
 */
export interface LoadedFont {
  font: hb.Font;
  upem: number;
  capHeight: number;
}
