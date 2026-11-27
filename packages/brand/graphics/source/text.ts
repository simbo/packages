import { readFile } from 'node:fs/promises';

import * as hb from 'harfbuzzjs';

import { formatPath, type Command } from '../../artwork/source/path.ts';

/**
 * The weights of Source Sans 3 in the repository.
 */
export const WEIGHTS = ['Regular', 'Semibold', 'Bold'] as const;

/**
 * A weight of Source Sans 3 in the repository.
 */
export type Weight = (typeof WEIGHTS)[number];

/**
 * The weights of Fira Code in the repository.
 */
export const CODE_WEIGHTS = ['Regular', 'Medium'] as const;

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
 * The letter spacing of titles: −1% of the size.
 */
export const TITLE_SPACING = -0.01;

/**
 * A font with the metrics the setting needs, in font units.
 */
interface LoadedFont {
  font: hb.Font;
  upem: number;
  capHeight: number;
}

/**
 * Loads a font file of the repository.
 *
 * @param path - The path below `fonts/`.
 * @returns The path and the font with its metrics.
 */
async function read(path: string): Promise<[string, LoadedFont]> {
  const file = await readFile(new URL(`../../fonts/${path}`, import.meta.url));
  const face = new hb.Face(new hb.Blob(file));
  const font = new hb.Font(face);
  return [path, { font, upem: face.upem, capHeight: font.getMetricPositionWithFallback(hb.MetricsTag.CAP_HEIGHT) }];
}

const fonts = new Map(
  await Promise.all([
    ...WEIGHTS.map(async weight => read(`source-sans-3/SourceSans3-${weight}.ttf`)),
    ...CODE_WEIGHTS.map(async weight => read(`fira-code/FiraCode-${weight}.ttf`)),
  ]),
);

/**
 * Returns a font file of the repository, loaded before.
 *
 * @param path - The path below `fonts/`.
 * @returns The font and its metrics.
 */
function load(path: string): LoadedFont {
  const loaded = fonts.get(path);
  if (loaded === undefined) throw new Error(`fonts/${path}: not loaded`);
  return loaded;
}

/**
 * Loads a weight of Source Sans 3.
 *
 * @param weight - The weight.
 * @returns The font and its metrics.
 */
function sans(weight: Weight): LoadedFont {
  return load(`source-sans-3/SourceSans3-${weight}.ttf`);
}

/**
 * Places the outlines of a glyph: scaled, moved, and turned from font units, which point up, to SVG,
 * which points down.
 *
 * @param outlines - The outlines in font units.
 * @param scale - The scale.
 * @param x - Where the origin of the glyph goes.
 * @param y - Where its baseline goes.
 * @returns The placed commands.
 */
function placeGlyph(outlines: readonly hb.SvgPathCommand[], scale: number, x: number, y: number): Command[] {
  return outlines.map(({ type, values }) => [
    type,
    ...values.map((value, index) => (index % 2 === 0 ? x + value * scale : y - value * scale)),
  ]);
}

/**
 * Sets a line in a font as outlines, shaped by HarfBuzz with the default features of the font, such
 * as kerning and ligatures.
 *
 * @param face - The font and its metrics.
 * @param text - The text.
 * @param capHeight - The cap height the text gets.
 * @param spacing - The letter spacing after every glyph, as a share of the size.
 * @param x - Where the text starts.
 * @param baseline - Where its baseline lies.
 * @returns The outlines, the advance width, and the lowest point.
 */
function setLine(
  face: LoadedFont,
  text: string,
  capHeight: number,
  spacing: number,
  x: number,
  baseline: number,
): SetText {
  const scale = capHeight / face.capHeight;
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(face.font, buffer);
  const commands: Command[] = [];
  let pen = x;
  let lowest = baseline;
  for (const glyph of buffer.getGlyphInfosAndPositions()) {
    const { codepoint: id, cluster, xAdvance = 0, xOffset = 0, yOffset = 0 } = glyph;
    if (id === 0) {
      const character = String.fromCodePoint(text.codePointAt(cluster) ?? 0);
      throw new Error(`The font has no glyph for "${character}" in "${text}"; remove or replace it`);
    }
    const originY = baseline - yOffset * scale;
    commands.push(...placeGlyph(face.font.glyphToJson(id), scale, pen + xOffset * scale, originY));
    const extents = face.font.glyphExtents(id);
    if (extents !== undefined) lowest = Math.max(lowest, originY - (extents.yBearing + extents.height) * scale);
    pen += xAdvance * scale + spacing * face.upem * scale;
  }
  return { path: formatPath(commands), width: pen - x, bottom: lowest };
}

/**
 * Sets a line of text in Source Sans 3 as outlines, with kerning and the letter spacing of titles.
 *
 * @param text - The text.
 * @param weight - The weight.
 * @param capHeight - The cap height the text gets.
 * @param x - Where the text starts.
 * @param baseline - Where its baseline lies.
 * @returns The outlines, the advance width, and the lowest point.
 */
export function setText(text: string, weight: Weight, capHeight: number, x = 0, baseline = 0): SetText {
  return setLine(sans(weight), text, capHeight, TITLE_SPACING, x, baseline);
}

/**
 * Sets a line of code, such as a repository handle, in Fira Code as outlines, with its ligatures and
 * without letter spacing, so the characters keep their grid.
 *
 * @param text - The code.
 * @param weight - Regular for code blocks, Medium where code stands alone.
 * @param capHeight - The cap height the code gets.
 * @param x - Where the code starts.
 * @param baseline - Where its baseline lies.
 * @returns The outlines, the advance width, and the lowest point.
 */
export function setCode(text: string, weight: CodeWeight, capHeight: number, x = 0, baseline = 0): SetText {
  return setLine(load(`fira-code/FiraCode-${weight}.ttf`), text, capHeight, 0, x, baseline);
}

/**
 * Returns the ascender of a weight of Source Sans 3: the top of the `l`.
 *
 * @param weight - The weight.
 * @param capHeight - The cap height the text gets.
 * @returns The height of the ascender above the baseline.
 */
export function ascender(weight: Weight, capHeight: number): number {
  const face = sans(weight);
  const extents = face.font.glyphExtents(face.font.glyph(0x6c) ?? 0);
  return ((extents?.yBearing ?? 0) * capHeight) / face.capHeight;
}
