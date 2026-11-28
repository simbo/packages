import { createHash } from 'node:crypto';

import sharp from 'sharp';

/**
 * The sizes of the web versions, each from its own export.
 */
export const WEB_SIZES = [128, 256, 512, 1024] as const;

/**
 * The formats of the web versions with their encoder settings.
 */
export const WEB_FORMATS = {
  avif: { quality: 70, effort: 9 },
  webp: { quality: 90, effort: 6 },
} as const;

/**
 * A web format.
 */
export type WebFormat = keyof typeof WEB_FORMATS;

/**
 * Records for each web version the export it was made from, its hash, and the encoder settings.
 */
export type WebManifest = Partial<Record<string, { source: string; sha256: string; settings: string }>>;

/**
 * Returns the encoder settings of a format as text, so a change of them makes the versions again.
 *
 * @param format - The web format.
 * @returns The settings, such as `quality=90 effort=6`.
 */
export function webSettings(format: WebFormat): string {
  return Object.entries(WEB_FORMATS[format])
    .map(([key, value]) => `${key}=${value}`)
    .join(' ');
}

/**
 * A web version to make: its path, its format, and its source export.
 */
export interface WebTarget {
  path: string;
  format: WebFormat;
  source: string;
}

/**
 * Returns the hash that ties a web version to its source.
 *
 * @param png - The cleaned export.
 * @returns The SHA-256 as hex.
 */
export function sourceHash(png: Buffer): string {
  return createHash('sha256').update(png).digest('hex');
}

/**
 * Lists the web versions, each with its source export.
 *
 * @param exportName - Names the export of a size and crop.
 * @returns The targets, paths relative to `avatar/`.
 */
export function webTargets(exportName: (size: number, round: boolean) => string): WebTarget[] {
  const targets: WebTarget[] = [];
  for (const size of WEB_SIZES) {
    for (const round of [false, true]) {
      for (const format of Object.keys(WEB_FORMATS) as WebFormat[]) {
        const source = exportName(size, round);
        // The web version has the name of its export, with its own extension.
        targets.push({ path: `web/${source.slice(0, -'.png'.length)}.${format}`, format, source });
      }
    }
  }
  return targets;
}

/**
 * Finds the web versions that are missing or were made from another source.
 *
 * @param targets - The web versions.
 * @param manifest - The manifest of the existing web versions.
 * @param hashes - The hashes of the current exports by name.
 * @param exists - Tells whether a web version exists.
 * @returns The targets to make again.
 */
export function staleTargets(
  targets: readonly WebTarget[],
  manifest: WebManifest,
  hashes: ReadonlyMap<string, string>,
  exists: (path: string) => boolean,
): WebTarget[] {
  return targets.filter(({ path, format, source }) => {
    const entry = manifest[path];
    return entry?.sha256 !== hashes.get(source) || entry?.settings !== webSettings(format) || !exists(path);
  });
}

/**
 * Writes the manifest in a stable order.
 *
 * @param targets - The web versions.
 * @param hashes - The hashes of the current exports by name.
 * @returns The manifest as JSON.
 */
export function writeManifest(targets: readonly WebTarget[], hashes: ReadonlyMap<string, string>): string {
  const manifest: WebManifest = {};
  const sorted = targets.toSorted((a, b) => a.path.localeCompare(b.path));
  for (const { path, format, source } of sorted) {
    manifest[path] = {
      source: `source/exports/${source}`,
      sha256: hashes.get(source) ?? '',
      settings: webSettings(format),
    };
  }
  return `${JSON.stringify(manifest, undefined, 2)}\n`;
}

/**
 * Encodes an export as a web version.
 *
 * @param png - The cleaned export.
 * @param format - The web format.
 * @returns The encoded image.
 */
export async function encodeWeb(png: Buffer, format: WebFormat): Promise<Buffer> {
  const image = sharp(png);
  return format === 'avif' ? image.avif(WEB_FORMATS.avif).toBuffer() : image.webp(WEB_FORMATS.webp).toBuffer();
}
