/**
 * A color token: sRGB components from 0 to 1 and the hex value in uppercase.
 */
export interface ColorToken {
  type: 'color';
  components: readonly [number, number, number];
  hex: string;
  description: string;
}

/**
 * A dimension token in pixels.
 */
export interface DimensionToken {
  type: 'dimension';
  px: number;
  description: string;
}

/**
 * A token of the subset of the DTCG format the brand uses.
 */
export type Token = ColorToken | DimensionToken;
