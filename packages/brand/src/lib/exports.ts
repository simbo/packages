import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { colorProfile, decodeRgba, readPng, RGBA, stripMetadata } from './png.ts';
import { rgb } from './tokens.ts';

/**
 * The ground of the avatar and the bots, C44.
 */
const C44 = rgb('color.brand.c44');

/**
 * Size and crop of an export.
 */
export interface ExportShape {
  size: number;
  round: boolean;
}

/**
 * How the exports of one image are named and checked.
 */
export interface ExportRules {
  /**
   * The start of every file name, such as `simbo-avatar`.
   */
  prefix: string;

  /**
   * Round exports whose circle may fill the canvas.
   */
  fullCircleSizes?: readonly number[];

  /**
   * The exports the build reads; each one missing is a problem.
   */
  required?: readonly ExportShape[];
}

/**
 * A pixel as red, green, blue, and alpha.
 */
type Rgba = readonly [number, number, number, number];

/**
 * The decoded pixels of an export.
 */
interface Pixels {
  width: number;
  height: number;
  pixels: Buffer;
}

/**
 * Returns the name of an export.
 *
 * @param prefix - The start of the file name.
 * @param shape - Size and crop.
 * @returns The file name, such as `simbo-avatar-round-512.png`.
 */
export function exportFileName(prefix: string, shape: ExportShape): string {
  return `${prefix}${shape.round ? '-round' : ''}-${shape.size}.png`;
}

/**
 * Reads size and crop from the name of an export.
 *
 * @param prefix - The start of the file name.
 * @param name - The file name.
 * @returns Size and crop, or `undefined` for other files.
 */
export function parseExportFileName(prefix: string, name: string): ExportShape | undefined {
  if (!name.startsWith(`${prefix}-`)) return undefined;
  const match = /^(round-)?(\d+)\.png$/.exec(name.slice(prefix.length + 1));
  return match === null ? undefined : { size: Number(match[2]), round: Boolean(match[1]) };
}

/**
 * Returns a pixel as red, green, blue, and alpha.
 *
 * @param image - The pixels.
 * @param x - The column.
 * @param y - The row.
 * @returns The four channels.
 */
function pixelAt(image: Pixels, x: number, y: number): Rgba {
  const offset = (y * image.width + x) * 4;
  const { pixels } = image;
  return [
    pixels.readUInt8(offset),
    pixels.readUInt8(offset + 1),
    pixels.readUInt8(offset + 2),
    pixels.readUInt8(offset + 3),
  ];
}

/**
 * Tells whether a pixel is opaque C44, within 1 per channel for the noise of scaling.
 *
 * @param pixel - The pixel as red, green, blue, and alpha.
 * @returns Whether it is C44.
 */
function isC44(pixel: Rgba): boolean {
  return pixel[3] === 255 && C44.every((channel, index) => Math.abs(pixel[index] - channel) <= 1);
}

/**
 * Checks the edge of a square export: opaque everywhere, C44 along the top.
 *
 * @param image - The pixels.
 * @returns The problems found.
 */
function checkSquare(image: Pixels): string[] {
  const problems: string[] = [];
  const top = Array.from({ length: image.width }, (_, x) => pixelAt(image, x, 0));
  if (top.some(pixel => !isC44(pixel))) problems.push('the top edge is not C44');
  for (let pixel = 0; pixel < image.width * image.height; pixel++) {
    if (image.pixels.readUInt8(pixel * 4 + 3) !== 255) {
      problems.push('a square export must be opaque');
      break;
    }
  }
  return problems;
}

/**
 * Checks the edge of a round export: transparent along all four edges.
 *
 * @param image - The pixels.
 * @returns The problems found.
 */
function checkRound(image: Pixels): string[] {
  const { width, height } = image;
  for (let index = 0; index < width; index++) {
    const edge = [
      pixelAt(image, index, 0),
      pixelAt(image, index, height - 1),
      pixelAt(image, 0, index),
      pixelAt(image, width - 1, index),
    ];
    if (edge.some(pixel => pixel[3] !== 0)) return ['the circle touches the edge'];
  }
  return [];
}

/**
 * Checks the edge of an export by its crop.
 *
 * @param image - The pixels.
 * @param shape - Size and crop.
 * @param rules - How the exports are checked.
 * @param colorType - The PNG color type.
 * @returns The problems found.
 */
function checkEdge(image: Pixels, shape: ExportShape, rules: ExportRules, colorType: number): string[] {
  if (!shape.round) return checkSquare(image);
  const transparency = colorType === RGBA ? [] : ['a round export needs transparency'];
  const fullCircle = rules.fullCircleSizes?.includes(shape.size) ?? false;
  return [...transparency, ...(fullCircle ? [] : checkRound(image))];
}

/**
 * Checks an export: true color, sRGB, its size, and its edge. A square export
 * is opaque with C44 along its top edge, within 1 per channel; a round export is
 * transparent along all four edges, so the circle keeps its smoothed outline.
 *
 * @param name - The file name.
 * @param png - The PNG file.
 * @param rules - How the exports are named and checked.
 * @returns The problems found, empty when the export is fine.
 */
export function checkExportFile(name: string, png: Buffer, rules: ExportRules): string[] {
  const expected = parseExportFileName(rules.prefix, name);
  if (expected === undefined) return [`${name}: not an export of ${rules.prefix}`];
  let profile: string | undefined;
  let image: Pixels;
  try {
    profile = colorProfile(png);
    image = decodeRgba(png);
  } catch {
    return [`${name}: not an 8-bit true color PNG`];
  }
  if (profile !== undefined && !profile.includes('sRGB')) return [`${name}: color profile "${profile}" is not sRGB`];
  return image.width === expected.size && image.height === expected.size
    ? checkEdge(image, expected, rules, readPng(png).colorType).map(problem => `${name}: ${problem}`)
    : [`${name}: ${image.width}×${image.height} instead of ${expected.size}`];
}

/**
 * The result of cleaning and checking the exports of a folder.
 */
export interface CheckedExports {
  /**
   * The problems found, empty when every export is fine.
   */
  problems: string[];

  /**
   * Every export by file name, as it is in the folder afterwards.
   */
  files: ReadonlyMap<string, Buffer>;
}

/**
 * Removes the metadata from every export in a folder and checks it, before the metadata is removed, so its color
 * profile counts. Every required export must be there.
 *
 * @param directory - The folder of the exports.
 * @param rules - The rules of every image whose exports are in the folder.
 * @param options - Options.
 * @param options.write - Whether to write the cleaned exports back; without it, metadata is reported as a problem, for
 * exports that may only change with the owner's consent.
 * @returns The problems found and the exports.
 */
export async function cleanAndCheckExports(
  directory: string,
  rules: readonly ExportRules[],
  { write = true }: { write?: boolean } = {},
): Promise<CheckedExports> {
  const names = await readdir(directory);
  const problems: string[] = [];
  for (const { prefix, required = [] } of rules) {
    const missing = new Set(required.map(shape => exportFileName(prefix, shape)).filter(name => !names.includes(name)));
    problems.push(...[...missing].map(name => `${name}: missing`));
  }
  const exports = names
    .map(name => ({ name, rule: rules.find(({ prefix }) => parseExportFileName(prefix, name) !== undefined) }))
    .filter((entry): entry is { name: string; rule: ExportRules } => entry.rule !== undefined);
  const results = await Promise.all(
    exports.map(async ({ name, rule }) => {
      const path = join(directory, name);
      const original = await readFile(path);
      const found = checkExportFile(name, original, rule);
      let cleaned: Buffer;
      try {
        cleaned = stripMetadata(original);
      } catch {
        // The check has reported the file that is not a PNG; it stays as it is.
        return { name, found, file: original };
      }
      if (write) {
        await writeFile(path, cleaned);
        return { name, found, file: cleaned };
      }
      if (!cleaned.equals(original)) found.push(`${name}: has metadata; strip it with the owner's consent`);
      return { name, found, file: original };
    }),
  );
  // Collected in the order of the folder, whichever file is done first.
  for (const { found } of results) problems.push(...found);
  return { problems, files: new Map(results.map(({ name, file }) => [name, file])) };
}

/**
 * Returns a reader of files read before.
 *
 * @param files - The files by name.
 * @returns Reads a file by its name; throws for a file that was not read.
 */
export function readerOf(files: ReadonlyMap<string, Buffer>): (name: string) => Buffer {
  return name => {
    const file = files.get(name);
    if (file === undefined) throw new Error(`${name}: not read`);
    return file;
  };
}

/**
 * Writes files below a folder, creating subfolders.
 * The files are written at the same time; they are started in the order given.
 *
 * @param directory - The folder.
 * @param files - The files by path relative to the folder.
 */
export async function writeFiles(directory: string, files: Readonly<Record<string, Buffer | string>>): Promise<void> {
  const targets = Object.entries(files).map(([path, content]) => [join(directory, path), content] as const);
  await Promise.all(
    [...new Set(targets.map(([target]) => dirname(target)))].map(async folder => mkdir(folder, { recursive: true })),
  );
  await Promise.all(targets.map(async ([target, content]) => writeFile(target, content)));
}
