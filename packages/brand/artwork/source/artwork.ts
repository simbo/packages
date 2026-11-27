import { color as colorToken } from '../../lib/tokens.ts';

import { formatList, round } from './geometry.ts';
import { formatPath, transformPath, type Command } from './path.ts';
import { CUT, HALF_OFFSET, RADIUS, STROKE, SYMBOL_EXTENTS, symbolCommands } from './symbol.ts';
import { O_RADIUS, WORDMARK_RIGHT } from './wordmark.ts';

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

/**
 * The ascender of the `b` and the baseline.
 */
const ASCENDER = 52;
const BASELINE = 200;

/**
 * The left edge of the `s`.
 */
const WORDMARK_LEFT = 20;

/**
 * The space between symbol and wordmark in the lockup: the outer radius of the `o`.
 */
export const LOCKUP_SPACE = O_RADIUS;

/**
 * The scale of the symbol in the lockup: its corners on the ascender and the baseline.
 */
export const LOCKUP_SCALE = (BASELINE - ASCENDER) / (2 * SYMBOL_EXTENTS[1]);

/**
 * The colors of the colorways.
 */
export const COLORS = {
  ink: colorToken('color.artwork.ink').hex,
  light: colorToken('color.artwork.light').hex,
  white: colorToken('color.artwork.white').hex,
  c44: colorToken('color.brand.c44').hex,
} as const;

/**
 * The style of the documentation files: ink on light, light on dark.
 */
const STYLE = `<style>svg{color:${COLORS.ink}}@media (prefers-color-scheme:dark){svg{color:${COLORS.light}}}</style>`;

/**
 * The style of the guide lines in figures.
 */
const GUIDE = `fill="none" stroke="${COLORS.c44}" stroke-width="1.5" vector-effect="non-scaling-stroke"`;
const DASHED = `${GUIDE} stroke-dasharray="6 4"`;

/**
 * Returns where the symbol stands in the lockup.
 *
 * @param scale - The scale of the symbol.
 * @returns The x of its center, with the right extent one lockup space before the `s`.
 */
function symbolCenter(scale: number): number {
  return WORDMARK_LEFT - LOCKUP_SPACE - SYMBOL_EXTENTS[0] * scale;
}

/**
 * Builds the artworks.
 *
 * @param word - The commands of the wordmark.
 * @returns The symbol, the wordmark, and the lockup.
 */
export function buildArtworks(word: readonly Command[]): Artworks {
  const [ex, ey] = SYMBOL_EXTENTS;
  const symbol = symbolCommands();

  const hx = symbolCenter(LOCKUP_SCALE);
  const hLeft = hx - ex * LOCKUP_SCALE;

  return {
    symbol: { viewBox: [-ex, -ey, 2 * ex, 2 * ey], path: formatPath(symbol) },
    wordmark: { viewBox: [WORDMARK_LEFT, ASCENDER, WORDMARK_RIGHT - WORDMARK_LEFT, 150], path: formatPath(word) },
    lockup: {
      viewBox: [hLeft, ASCENDER, WORDMARK_RIGHT - hLeft, 150],
      path: formatPath([...transformPath(symbol, LOCKUP_SCALE, hx, 126), ...word]),
    },
  };
}

/**
 * Renders an artwork as an SVG file.
 *
 * @param artwork - The artwork.
 * @param fill - A fixed color, or none for the documentation file that follows the color scheme.
 * @returns The SVG.
 */
export function renderArtwork(artwork: Artwork, fill?: string): string {
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${formatList(artwork.viewBox)}">`;
  const body =
    fill === undefined
      ? `${STYLE}<path fill="currentColor" fill-rule="evenodd" d="${artwork.path}"/>`
      : `<path fill="${fill}" fill-rule="evenodd" d="${artwork.path}"/>`;
  return `${head}${body}</svg>\n`;
}

/**
 * Renders the icons of the symbol.
 *
 * @param symbol - The path data of the symbol.
 * @returns The icons by file name.
 */
export function renderIcons(symbol: string): Record<string, string> {
  const favicon = Math.ceil(SYMBOL_EXTENTS[0]);
  // The symbol keeps its size; the ground grows around it.
  const square = (side: number, ground: string, fill: string, radius = 0): string => {
    const h = side / 2;
    const corner = radius > 0 ? ` rx="${round(radius * side)}"` : '';
    const rect = `<rect x="${round(-h)}" y="${round(-h)}" width="${round(side)}" height="${round(side)}"${corner} fill="${ground}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${formatList([-h, -h, side, side])}">${rect}<path fill="${fill}" d="${symbol}"/></svg>\n`;
  };
  return {
    // Free-standing on a square artboard, in C44.
    'favicon.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${formatList([-favicon, -favicon, 2 * favicon, 2 * favicon])}"><path fill="${COLORS.c44}" d="${symbol}"/></svg>\n`,
    // The disc is half the side.
    'app-icon.svg': square(4 * RADIUS, COLORS.c44, COLORS.white, 0.224),
    'app-icon-square.svg': square(4 * RADIUS, COLORS.c44, COLORS.white),
    // For surfaces that crop round: the disc is 0.45 of the side.
    'profile.svg': square((2 * RADIUS) / 0.45, COLORS.ink, COLORS.light),
  };
}

/**
 * Wraps content in a figure that follows the color scheme, one pixel per unit, so pages show it at
 * a known size.
 *
 * @param viewBox - The view box.
 * @param body - The content.
 * @returns The SVG.
 */
function figure(viewBox: readonly number[], body: string): string {
  const size = `width="${Math.round(viewBox[2] ?? 0)}" height="${Math.round(viewBox[3] ?? 0)}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${formatList(viewBox)}">${STYLE}${body}</svg>\n`;
}

/**
 * Renders path data in the color of the figure.
 *
 * @param path - The path data.
 * @returns The path element.
 */
function ink(path: string): string {
  return `<path fill="currentColor" fill-rule="evenodd" d="${path}"/>`;
}

/**
 * Renders a guide line.
 *
 * @param from - The start.
 * @param to - The end.
 * @returns The path element.
 */
function line(from: readonly [number, number], to: readonly [number, number]): string {
  return `<path d="M${round(from[0])},${round(from[1])} L${round(to[0])},${round(to[1])}" ${GUIDE}/>`;
}

/**
 * Renders a rectangle.
 *
 * @param box - The box as x, y, width, and height.
 * @param attributes - The attributes of the rectangle.
 * @returns The rect element.
 */
function rectangle(box: readonly [number, number, number, number], attributes: string): string {
  const [x, y, w, h] = box;
  return `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" ${attributes}/>`;
}

/**
 * Renders an artwork with its extents and its clear space.
 *
 * @param artwork - The artwork.
 * @param margin - The clear space.
 * @param extra - Further guides.
 * @returns The SVG.
 */
function withClearSpace(artwork: Artwork, margin: number, extra = ''): string {
  const [x, y, w, h] = artwork.viewBox;
  return figure(
    [x - margin - 10, y - margin - 10, w + 2 * margin + 20, h + 2 * margin + 20],
    rectangle([x - margin, y - margin, w + 2 * margin, h + 2 * margin], DASHED) +
      rectangle([x, y, w, h], GUIDE) +
      extra +
      ink(artwork.path),
  );
}

/**
 * Renders the figures of the guide: constructions, clear space, and misuse.
 *
 * @param artworks - The artworks.
 * @param word - The commands of the wordmark.
 * @returns The figures by file name.
 */
export function renderFigures(artworks: Artworks, word: readonly Command[]): Record<string, string> {
  const symbol = symbolCommands();
  const lockup = artworks.lockup;
  const left = lockup.viewBox[0];
  const [mx, , mw] = artworks.symbol.viewBox;
  const box = [mx - 20, mx - 20, mw + 40, mw + 40];
  const ring = mw / 2 + 12;
  const rescaled = LOCKUP_SCALE * 1.4;
  const rx = symbolCenter(rescaled);
  const [ex, ey] = SYMBOL_EXTENTS;
  const reach = RADIUS + 40;
  const rescaledLockup = formatPath([...transformPath(symbol, rescaled, rx, 126), ...word]);
  const twoToneSymbol = formatPath(transformPath(symbol, LOCKUP_SCALE, symbolCenter(LOCKUP_SCALE), 126));
  const disc = (side: number): string =>
    `<circle cx="${round(side * HALF_OFFSET[0])}" cy="${round(side * HALF_OFFSET[1])}" r="${RADIUS}" ${GUIDE}/>`;

  return {
    // Ascender and baseline across the lockup, and the space between symbol and s.
    'lockup-construction.svg': withClearSpace(
      lockup,
      100,
      line([left - 30, ASCENDER], [WORDMARK_RIGHT + 30, ASCENDER]) +
        line([left - 30, BASELINE], [WORDMARK_RIGHT + 30, BASELINE]) +
        line([-32.5, 40], [-32.5, 212]) +
        line([WORDMARK_LEFT, 40], [WORDMARK_LEFT, 212]),
    ),
    // The wordmark of the guide with its lines, so it reads as a figure; it is no artwork of its own.
    'wordmark-construction.svg': figure(
      [WORDMARK_LEFT - 40, ASCENDER - 12, WORDMARK_RIGHT - WORDMARK_LEFT + 80, 150 + 24],
      line([WORDMARK_LEFT - 30, ASCENDER], [WORDMARK_RIGHT + 30, ASCENDER]) +
        line([WORDMARK_LEFT - 30, BASELINE - 100], [WORDMARK_RIGHT + 30, BASELINE - 100]) +
        line([WORDMARK_LEFT - 30, BASELINE], [WORDMARK_RIGHT + 30, BASELINE]) +
        ink(artworks.wordmark.path),
    ),
    'symbol-clear-space.svg': withClearSpace(artworks.symbol, 3 * STROKE),
    'symbol-construction.svg': figure(
      [artworks.symbol.viewBox[0] - 50, -reach, artworks.symbol.viewBox[2] + 100, 2 * reach],
      disc(1) +
        disc(-1) +
        line([-reach * CUT[0], -reach * CUT[1]], [reach * CUT[0], reach * CUT[1]]) +
        line([0, -reach], [0, reach]) +
        ink(artworks.symbol.path),
    ),
    'misuse-mirrored.svg': figure(box, `<g transform="scale(-1 1)">${ink(artworks.symbol.path)}</g>`),
    'misuse-rotated.svg': figure(box, `<g transform="rotate(90)">${ink(artworks.symbol.path)}</g>`),
    'misuse-outlined.svg': figure(
      box,
      `<path fill="none" stroke="currentColor" stroke-width="8" d="${artworks.symbol.path}"/>`,
    ),
    'misuse-two-colors.svg': figure(
      box,
      `<path fill="${COLORS.c44}" d="${formatPath(symbol.slice(0, 4))}"/><path fill="currentColor" d="${formatPath(symbol.slice(4))}"/>`,
    ),
    'misuse-circle.svg': figure(
      box,
      `<circle r="${round(ring)}" fill="none" stroke="currentColor" stroke-width="6"/><g transform="scale(0.85)">${ink(artworks.symbol.path)}</g>`,
    ),
    'misuse-c44-circle.svg': figure(
      box,
      `<circle r="${round(ring)}" fill="${COLORS.c44}"/><g transform="scale(0.7)"><path fill="${COLORS.white}" d="${artworks.symbol.path}"/></g>`,
    ),
    'misuse-rescaled-lockup.svg': figure(
      [rx - ex * rescaled, 126 - ey * rescaled, WORDMARK_RIGHT - (rx - ex * rescaled), 2 * ey * rescaled],
      ink(rescaledLockup),
    ),
    'misuse-wordmark-alone.svg': figure(artworks.wordmark.viewBox, ink(artworks.wordmark.path)),
    'misuse-two-tone-lockup.svg': figure(
      lockup.viewBox,
      `<path fill="${COLORS.c44}" d="${twoToneSymbol}"/>${ink(formatPath(word))}`,
    ),
  };
}

/**
 * Renders every file of the artwork.
 *
 * @param word - The commands of the wordmark.
 * @returns The files by path relative to `artwork/`.
 */
export function renderArtworkFiles(word: readonly Command[]): Record<string, string> {
  const artworks = buildArtworks(word);
  const files: Record<string, string> = {};
  // The wordmark is no artwork of its own: it gets no file.
  for (const name of ['symbol', 'lockup'] as const) {
    files[`${name}.svg`] = renderArtwork(artworks[name]);
    for (const [color, hex] of Object.entries(COLORS)) {
      files[`colorways/${name}-${color}.svg`] = renderArtwork(artworks[name], hex);
    }
  }
  const icons = renderIcons(artworks.symbol.path);
  const figures = renderFigures(artworks, word);
  for (const [name, svg] of Object.entries(icons)) files[`icons/${name}`] = svg;
  for (const [name, svg] of Object.entries(figures)) files[`figures/${name}`] = svg;
  return files;
}
