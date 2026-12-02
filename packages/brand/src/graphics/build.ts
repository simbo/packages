// Builds the graphics: social previews, the organization avatar, and the files of READMEs. Usage: node src/graphics/build.ts

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

import { writeFiles } from '../lib/exports.ts';
import { rgb } from '../lib/tokens.ts';

import { cornerLockupBox, INDEPENDENT_PROJECTS, PREVIEW, renderGraphics, renderLockupOverlay } from './graphics.ts';
import type { CornerTone } from './graphics.types.ts';

/**
 * The folder of the graphics.
 */
export const GRAPHICS_DIRECTORY = fileURLToPath(new URL('../../graphics/', import.meta.url));

/**
 * The pictures of the independent projects, as their projects deliver them.
 */
export const PICTURES_DIRECTORY = fileURLToPath(new URL('../../graphics/source/pictures/', import.meta.url));

/**
 * The square app icon, the avatar of organizations.
 */
export const APP_ICON = fileURLToPath(new URL('../../artwork/icons/app-icon-square.svg', import.meta.url));

/**
 * The files of the artwork that READMEs embed, by path relative to `graphics/`.
 */
export const README_FILES: Readonly<Record<string, string>> = {
  'readme/lockup.svg': fileURLToPath(new URL('../../artwork/lockup.svg', import.meta.url)),
};

/**
 * The symbol in C44, the source of the symbol before the title of READMEs.
 */
export const TITLE_SYMBOL = fileURLToPath(new URL('../../artwork/colorways/symbol-c44.svg', import.meta.url));

/**
 * The gap after the symbol before the title of READMEs, as a share of its height: as wide as the cut
 * in the disc. With the space that follows it in the heading, it makes the gap between symbol and title.
 */
export const TITLE_SYMBOL_GAP = 0.14;

/**
 * Widens the view box of the symbol to the right by its gap, so a README needs a single space
 * between the symbol and the title.
 *
 * @param svg - The symbol in C44.
 * @returns The symbol with the gap.
 */
export function titleSymbol(svg: string): string {
  return svg.replace(/viewBox="([^"]+)"/, (_match, box: string) => {
    const [x = 0, y = 0, width = 0, height = 0] = box.split(' ').map(Number);
    const wide = Math.round((width + height * TITLE_SYMBOL_GAP) * 100) / 100;
    return `viewBox="${[x, y, wide, height].join(' ')}"`;
  });
}

/**
 * The least contrast between the lockup and every pixel of the ground under it and its clear
 * space.
 */
export const MIN_LOCKUP_CONTRAST = 3;

/**
 * Returns the relative luminance of an sRGB color, as WCAG defines it.
 *
 * @param channels - Red, green, and blue from 0 to 255.
 * @returns The luminance from 0 to 1.
 */
export function luminance(channels: readonly [number, number, number]): number {
  const linear = (value: number): number => {
    const share = value / 255;
    return share <= 4.045e-2 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(channels[0]) + 0.7152 * linear(channels[1]) + 0.0722 * linear(channels[2]);
}

/**
 * Returns the lowest contrast between a tone and the pixels of the ground under the lockup and
 * its clear space.
 *
 * @param picture - The picture, already at the size of a social preview.
 * @param tone - The tone of the lockup.
 * @returns The contrast ratio.
 */
export async function lockupContrast(picture: ReturnType<typeof sharp>, tone: CornerTone): Promise<number> {
  const [left, top, width, height] = cornerLockupBox();
  const { data, info } = await picture
    .clone()
    .extract({ left: Math.floor(left), top: Math.floor(top), width: Math.ceil(width), height: Math.ceil(height) })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const own = luminance(rgb(`color.artwork.${tone}`));
  let lowest = Infinity;
  for (let index = 0; index < data.length; index += info.channels) {
    const ground = luminance([data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0]);
    lowest = Math.min(lowest, (Math.max(own, ground) + 0.05) / (Math.min(own, ground) + 0.05));
  }
  return lowest;
}

/**
 * Lays the lockup over an independent project's own design, as JPEG: these designs are
 * pictures, too large as PNG. The picture must be 2:1 and at least the size of a social preview,
 * and the tone must keep its contrast to every pixel under the lockup and its clear space.
 *
 * @param source - The path of the design, or the design itself.
 * @param tone - The tone of the lockup.
 * @returns The JPEG.
 */
export async function stampLockup(source: string | Buffer, tone: CornerTone): Promise<Buffer> {
  const { width, height } = await sharp(source).metadata();
  const label = typeof source === 'string' ? source : 'The picture';
  if (width !== 2 * height || width < PREVIEW.width) {
    throw new Error(
      `${label} is ${width} × ${height}px, not 2:1 and at least ${PREVIEW.width} × ${PREVIEW.height}px; crop or enlarge it`,
    );
  }
  const picture = sharp(await sharp(source).resize({ width: PREVIEW.width, height: PREVIEW.height }).png().toBuffer());
  const contrast = await lockupContrast(picture, tone);
  if (contrast < MIN_LOCKUP_CONTRAST) {
    throw new Error(
      `The lockup in ${tone} has a contrast of ${contrast.toFixed(2)}:1 on ${label}, below 3:1; change the tone or the picture`,
    );
  }
  const overlay = Buffer.from(renderLockupOverlay(tone));
  return picture
    .composite([{ input: await sharp(overlay, { density: 300 }).resize({ width: PREVIEW.width }).png().toBuffer() }])
    .jpeg({ quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer();
}

/**
 * The side of the organization avatar.
 */
export const AVATAR_SIZE = 1024;

/**
 * The largest file GitHub accepts as social preview or avatar.
 */
export const MAX_UPLOAD_BYTES = 1024 * 1024;

/**
 * Renders an SVG as a PNG of a given width, without metadata.
 *
 * @param svg - The SVG.
 * @param width - The width in pixels.
 * @returns The PNG.
 */
export async function rasterize(svg: string, width: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: 300 }).resize({ width }).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * Builds every file of the graphics.
 *
 * @returns The files by path relative to `graphics/`.
 */
export async function buildGraphics(): Promise<Record<string, Buffer | string>> {
  const svgs = renderGraphics();
  // Made at the same time; the files keep the order of their kinds.
  const made: (readonly [string, Buffer | string])[] = await Promise.all([
    ...Object.entries(svgs)
      .filter(([path]) => path.startsWith('github-social-previews/') && path.endsWith('.svg'))
      .map(async ([path, svg]) => [path.replace(/\.svg$/, '.png'), await rasterize(svg, 1280)] as const),
    ...Object.entries(INDEPENDENT_PROJECTS).map(
      async ([file, { picture, tone }]) =>
        [
          `github-social-previews/independent/${file}.jpg`,
          await stampLockup(join(PICTURES_DIRECTORY, picture), tone),
        ] as const,
    ),
    (async () =>
      ['organization-avatar.png', await rasterize(await readFile(APP_ICON, 'utf8'), AVATAR_SIZE)] as const)(),
    (async () => ['readme/title-symbol.svg', titleSymbol(await readFile(TITLE_SYMBOL, 'utf8'))] as const)(),
    ...Object.entries(README_FILES).map(async ([path, source]) => [path, await readFile(source, 'utf8')] as const),
  ]);
  return { ...svgs, ...Object.fromEntries(made) };
}

if (process.argv[1] === import.meta.filename) {
  const files = await buildGraphics();
  const large = Object.entries(files).filter(([, content]) => Buffer.byteLength(content) > MAX_UPLOAD_BYTES);
  if (large.length > 0) {
    process.stderr.write(`${large.map(([path]) => `${path}: larger than GitHub accepts`).join('\n')}\n`);
    process.exitCode = 1;
  } else {
    await writeFiles(GRAPHICS_DIRECTORY, files);
    process.stdout.write(`${Object.keys(files).length} files in ${join('graphics')}\n`);
  }
}
