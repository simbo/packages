// Packs the favicon bitmaps into favicon.ico, writes the Apple touch icon as RGB, and copies the PNG versions of the app icon and the symbol without metadata. The bitmaps come from rasterize.html, rendered by a browser into artwork/source/bitmaps/.
// Usage: node src/artwork/icons.ts

import { readdir, readFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { packIco } from '@simbo/ico';
import { readHeader, stripMetadata } from '@simbo/png-utils';

import { readerOf, writeFiles } from '../lib/exports.ts';
import { toRgb } from '../lib/pixels.ts';

/**
 * The sizes of the favicon bitmaps.
 */
export const FAVICON_SIZES = [32, 48] as const;

/**
 * The sizes of the PNG versions of the app icon and the symbol.
 */
export const PNG_SIZES = [512, 1024] as const;

/**
 * Reads a favicon bitmap and checks that it has its size, as the ICO file states it.
 *
 * @param read - Reads a bitmap from `artwork/source/bitmaps/`.
 * @param size - The size in pixels.
 * @returns The bitmap without metadata.
 */
function faviconFrame(read: (name: string) => Uint8Array, size: number): Uint8Array {
  const name = `favicon-${size}.png`;
  const png = read(name);
  const { width, height } = readHeader(png);
  if (width !== size || height !== size) throw new Error(`${name}: ${width}×${height} instead of ${size}`);
  return stripMetadata(png);
}

/**
 * Builds the bitmap files of the artwork.
 *
 * @param read - Reads a bitmap from `artwork/source/bitmaps/`.
 * @returns The files by path in `artwork/`.
 */
export async function buildIcons(read: (name: string) => Uint8Array): Promise<Record<string, Uint8Array>> {
  const frames = FAVICON_SIZES.map(size => faviconFrame(read, size));
  return {
    'icons/favicon.ico': packIco(frames),
    'icons/apple-touch-icon.png': await toRgb(read('apple-touch-icon.png')),
    ...Object.fromEntries(
      PNG_SIZES.flatMap(size => [
        [`icons/app-icon-${size}.png`, stripMetadata(read(`app-icon-${size}.png`))],
        [`colorways/symbol-c44-${size}.png`, stripMetadata(read(`symbol-c44-${size}.png`))],
      ]),
    ),
  };
}

/**
 * Reads every bitmap in `artwork/source/bitmaps/`.
 *
 * @returns Reads a bitmap by its file name.
 */
export async function readBitmaps(): Promise<(name: string) => Uint8Array> {
  const bitmaps = new URL('../../artwork/source/bitmaps/', import.meta.url);
  const names = (await readdir(bitmaps)).filter(name => name.endsWith('.png'));
  const files = await Promise.all(names.map(async name => [name, await readFile(new URL(name, bitmaps))] as const));
  return readerOf(new Map(files));
}

if (process.argv[1] === import.meta.filename) {
  await writeFiles(fileURLToPath(new URL('../../artwork/', import.meta.url)), await buildIcons(await readBitmaps()));
}
