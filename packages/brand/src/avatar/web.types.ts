import type { WEB_FORMATS } from './web.ts';

/**
 * A web format.
 */
export type WebFormat = keyof typeof WEB_FORMATS;

/**
 * Records for each web version the export it was made from, its hash, and the encoder settings.
 */
export type WebManifest = Partial<Record<string, { source: string; sha256: string; settings: string }>>;

/**
 * A web version to make: its path, its format, and its source export.
 */
export interface WebTarget {
  path: string;
  format: WebFormat;
  source: string;
}
