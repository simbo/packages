// Cleans the PNG exports of the avatar, checks them, and builds the avatar files, icons, and web versions from them.
// Usage: node src/avatar/build.ts

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { isFile } from '@simbo/accessible';
import { packIco } from '@simbo/ico';
import { PNG_COLOR_TYPE, readHeader } from '@simbo/png-utils';

import {
  checkExportFile,
  cleanAndCheckExports,
  exportFileName,
  parseExportFileName,
  readerOf,
  writeFiles,
} from '../lib/exports.ts';
import type { ExportRules, ExportShape } from '../lib/exports.types.ts';
import { toRgb } from '../lib/pixels.ts';

import { encodeWeb, sourceHash, staleTargets, WEB_SIZES, webTargets, writeManifest } from './web.ts';
import type { WebManifest } from './web.types.ts';

/**
 * The folder of the avatar.
 */
export const AVATAR_DIRECTORY = fileURLToPath(new URL('../../avatar/', import.meta.url));

/**
 * The folder of the PNG exports from Pixelmator.
 */
export const EXPORTS_DIRECTORY = join(AVATAR_DIRECTORY, 'source/exports');

/**
 * Round exports whose circle may fill the canvas: at 32 px, a margin of 1 px
 * would cost more of the circle than the smoothed edge gains.
 */
export const FULL_CIRCLE_SIZES: readonly number[] = [32];

/**
 * The start of the file name of every export and web version.
 */
export const AVATAR_PREFIX = 'simbo-avatar';

/**
 * Lists the PNG fallbacks of the web versions, one per size and crop.
 *
 * @returns The fallbacks by path relative to `avatar/`.
 */
function webFallbacks(): Record<string, { size: number; round: boolean }> {
  const fallbacks: Record<string, { size: number; round: boolean }> = {};
  for (const size of WEB_SIZES) {
    for (const round of [false, true]) {
      fallbacks[`web/${exportFileName(AVATAR_PREFIX, { size, round })}`] = { size, round };
    }
  }
  return fallbacks;
}

/**
 * Which export makes which file, as size and crop. The PNG files in `web/`
 * are the fallbacks of the AVIF and WebP versions.
 */
export const OUTPUTS: Readonly<Record<string, { size: number; round: boolean }>> = {
  'simbo-avatar.png': { size: 512, round: false },
  'simbo-avatar-round.png': { size: 512, round: true },
  'simbo-avatar-large.png': { size: 2048, round: false },
  'simbo-avatar-large-round.png': { size: 2048, round: true },
  'icons/apple-touch-icon.png': { size: 180, round: false },
  'icons/favicon.png': { size: 64, round: true },
  'icons/favicon.ico': { size: 32, round: true },
  ...webFallbacks(),
};

/**
 * How the exports of the avatar are named and checked.
 */
export const AVATAR_EXPORTS: ExportRules = {
  prefix: AVATAR_PREFIX,
  fullCircleSizes: FULL_CIRCLE_SIZES,
  required: Object.values(OUTPUTS),
};

/**
 * Returns the name of an export.
 *
 * @param size - The size in pixels.
 * @param round - Whether it is the round crop.
 * @returns The file name in the exports folder.
 */
export function exportName(size: number, round: boolean): string {
  return exportFileName(AVATAR_EXPORTS.prefix, { size, round });
}

/**
 * Reads size and crop from the name of an export.
 *
 * @param name - The file name.
 * @returns Size and crop, or `undefined` for other files.
 */
export function parseExportName(name: string): ExportShape | undefined {
  return parseExportFileName(AVATAR_EXPORTS.prefix, name);
}

/**
 * Checks an export of the avatar.
 *
 * @param name - The file name.
 * @param png - The PNG file.
 * @returns The problems found, empty when the export is fine.
 */
export async function checkExport(name: string, png: Uint8Array): Promise<string[]> {
  return checkExportFile(name, png, AVATAR_EXPORTS);
}

/**
 * Builds the avatar files and icons from cleaned exports.
 *
 * @param read - Reads a cleaned export by its file name.
 * @returns The files by path relative to `avatar/`.
 */
export async function buildAvatar(read: (name: string) => Uint8Array): Promise<Record<string, Uint8Array>> {
  const files: Record<string, Uint8Array> = {};
  for (const [path, { size, round }] of Object.entries(OUTPUTS)) {
    const png = read(exportName(size, round));
    if (path.endsWith('.ico')) files[path] = packIco([png]);
    else if (path === 'icons/apple-touch-icon.png' && readHeader(png).colorType === PNG_COLOR_TYPE.trueColorAlpha) {
      files[path] = await toRgb(png);
    } else files[path] = png;
  }
  return files;
}

/**
 * The manifest of the web versions.
 */
export const WEB_MANIFEST = join(AVATAR_DIRECTORY, 'web/manifest.json');

/**
 * Reads the manifest of the web versions.
 *
 * @returns The manifest, empty when there is none yet.
 */
async function readManifest(): Promise<WebManifest> {
  try {
    return JSON.parse(await readFile(WEB_MANIFEST, 'utf8')) as WebManifest;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
}

/**
 * Makes the web versions that are missing or out of date, and writes their manifest.
 * Encoders differ between platforms, so up-to-date versions are kept as they are.
 *
 * @param read - Reads a cleaned export by its file name.
 * @returns The paths of the web versions made again.
 */
async function buildWeb(read: (name: string) => Uint8Array): Promise<string[]> {
  const targets = webTargets(exportName);
  const hashes = new Map(targets.map(({ source }) => [source, sourceHash(read(source))]));
  const [manifest, found] = await Promise.all([
    readManifest(),
    Promise.all(targets.map(async ({ path }) => ((await isFile(join(AVATAR_DIRECTORY, path))) ? [path] : []))),
  ]);
  const existing = new Set(found.flat());
  const stale = staleTargets(targets, manifest, hashes, path => existing.has(path));
  await mkdir(dirname(WEB_MANIFEST), { recursive: true });
  await Promise.all(
    stale.map(async ({ path, format, source }) =>
      writeFile(join(AVATAR_DIRECTORY, path), await encodeWeb(read(source), format)),
    ),
  );
  await writeFile(WEB_MANIFEST, writeManifest(targets, hashes));
  return stale.map(({ path }) => path);
}

if (process.argv[1] === import.meta.filename) {
  // The exports are sources of the avatar and change only with the owner's consent, so they are checked, not cleaned.
  const { problems, files } = await cleanAndCheckExports(EXPORTS_DIRECTORY, [AVATAR_EXPORTS], { write: false });
  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.exitCode = 1;
  } else {
    const read = readerOf(files);
    await writeFiles(AVATAR_DIRECTORY, await buildAvatar(read));
    const made = await buildWeb(read);
    for (const path of made) process.stdout.write(`made ${path}\n`);
  }
}
