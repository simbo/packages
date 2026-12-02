/**
 * An artwork by its view box, tight to its extents, and its path data.
 */
export interface Artwork {
  viewBox: readonly [number, number, number, number];
  path: string;
}

/**
 * The artworks by name. The wordmark is built for the lockup and the figures; it is no
 * artwork of its own.
 */
export type Artworks = Record<'symbol' | 'wordmark' | 'lockup', Artwork>;
