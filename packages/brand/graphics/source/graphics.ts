import { readFile } from 'node:fs/promises';

import { buildArtworks, COLORS, LOCKUP_SCALE, LOCKUP_SPACE, type Artwork } from '../../artwork/source/artwork.ts';
import { WORDMARK_SOURCE } from '../../artwork/source/build.ts';
import { formatPath, parsePath, transformPath } from '../../artwork/source/path.ts';
import { SYMBOL_EXTENTS } from '../../artwork/source/symbol.ts';
import { wordmarkCommands } from '../../artwork/source/wordmark.ts';

import { primerColors, type Theme } from './primer.ts';
import { renderShowcase } from './showcase.ts';
import { ascender, setCode, setText, type SetText, type Weight } from './text.ts';

/**
 * The size of a social preview.
 */
export const PREVIEW = { width: 1280, height: 640 } as const;

/**
 * The least space between the content of a social preview and its edges, for crops.
 */
export const PREVIEW_MARGIN = 120;

/**
 * The cap heights of the name in a social preview: the first, and the steps for longer names. A
 * name that does not fit on one line at the last step breaks onto a second line.
 */
export const NAME_CAP_HEIGHTS = [72, 64, 56, 48] as const;

/**
 * The distance between the baselines of a name on two lines, as a share of its cap height.
 */
export const NAME_LINE = 1.65;

/**
 * The cap heights of the description, Source Sans 3 Regular at 40 pixels, and the step for long
 * descriptions. The address always stays smaller.
 */
export const DESCRIPTION_CAP_HEIGHTS = [26, 24] as const;

/**
 * The distance between the baselines of the description, as a share of its cap height: 1.4 times
 * its size, 56px at the first step.
 */
export const DESCRIPTION_LINE = 56 / 26;

/**
 * The most lines a description may take.
 */
export const DESCRIPTION_LINES = 2;

/**
 * The cap heights of the address, Fira Code Medium at 32 pixels, and the steps for long addresses.
 */
export const ADDRESS_CAP_HEIGHTS = [22, 20, 18] as const;

/**
 * The least space between the address and the right edge: an address may reach beyond the column
 * of the text before it steps down.
 */
export const ADDRESS_RIGHT_MARGIN = 80;

/**
 * The space between the last line of the description and the address.
 */
export const ADDRESS_SPACE = 80;

/**
 * The least space between the top of the name and the upper edge. A generic block starts here and
 * grows downward; a branded block is centered, but never starts higher.
 */
export const PREVIEW_TOP = 120;

/**
 * How far a branded block stands above the geometric center, to sit on the optical one.
 */
export const OPTICAL_LIFT = 12;

/**
 * How far up the text of a generic preview may move to keep the space above the lockup free.
 */
export const PREVIEW_MIN_TOP = 80;

/**
 * The least space between the text and the lower edge.
 */
export const PREVIEW_MIN_BOTTOM = 80;

/**
 * The lockup in the corner of a generic social preview: its height, its distance from the right
 * and lower edges, and the free space it keeps above itself, as a share of its height.
 */
export const CORNER_LOCKUP = { height: 36, inset: 80, free: 2 } as const;

/**
 * The clear space around the lockup, as a share of its height ([artwork](../../docs/artwork.md#clear-space)).
 */
export const CLEAR_SPACE_SHARE = 0.67;

/**
 * The weight of the name in a branded title.
 */
export const BRANDED_TITLE_WEIGHT: Weight = 'Semibold';

const artworks = buildArtworks(wordmarkCommands(await readFile(WORDMARK_SOURCE, 'utf8')));
const symbolCommands = parsePath(artworks.symbol.path);
const lockupCommands = parsePath(artworks.lockup.path);

/**
 * The positions of a project on the brand ([system](../../docs/system.md)).
 */
export type Position = 'branded' | 'generic';

/**
 * What a social preview shows of a project.
 */
export interface Project {
  /**
   * The name as in the title of its README, such as `Simbo’s Packages`.
   */
  name: string;

  /**
   * The description of the repository.
   */
  description: string;

  /**
   * The address without protocol, such as `github.com/simbo/packages`.
   */
  address: string;
}

/**
 * The look of a social preview.
 */
export interface PreviewStyle {
  position: Position;

  /**
   * The theme of a generic preview.
   */
  theme?: Theme;

  /**
   * The lockup in the corner of a generic preview, to compare variants.
   */
  lockup?: { height: number; inset: number; free: number };
}

/**
 * A branded title as path data, with its extents.
 */
export interface BrandedTitle {
  symbol: string;
  name: string;
  viewBox: Artwork['viewBox'];

  /**
   * Where the name starts.
   */
  textX: number;
}

/**
 * Renders a filled path.
 *
 * @param path - The path data.
 * @param fill - The color.
 * @param rule - The fill rule: the artwork is even-odd, type is nonzero.
 * @returns The path element.
 */
function fillPath(path: string, fill: string, rule: 'evenodd' | 'nonzero'): string {
  return `<path fill="${fill}"${rule === 'evenodd' ? ' fill-rule="evenodd"' : ''} d="${path}"/>`;
}

/**
 * Builds a branded title: the symbol and the name of a project, never the wordmark. The symbol
 * reaches from the baseline to the ascender of the name, as it reaches to the ascender of the
 * wordmark in the lockup, and keeps the same space to the name in proportion.
 *
 * @param name - The name of the project.
 * @param capHeight - The cap height of the name.
 * @param x - The left edge.
 * @param baseline - The baseline.
 * @returns The path data of symbol and name, the extents, and where the name starts.
 */
export function brandedTitle(name: string, capHeight: number, x = 0, baseline = 0): BrandedTitle {
  const height = ascender(BRANDED_TITLE_WEIGHT, capHeight);
  const scale = height / (2 * SYMBOL_EXTENTS[1]);
  const width = 2 * SYMBOL_EXTENTS[0] * scale;
  const space = (LOCKUP_SPACE * scale) / LOCKUP_SCALE;
  const textX = x + width + space;
  const text = setText(name, BRANDED_TITLE_WEIGHT, capHeight, textX, baseline);
  return {
    symbol: formatPath(transformPath(symbolCommands, scale, x + width / 2, baseline - height / 2)),
    name: text.path,
    viewBox: [x, baseline - height, width + space + text.width, Math.max(baseline, text.bottom) - baseline + height],
    textX,
  };
}

/**
 * Breaks a description into at most two lines that fit a width: one line if it fits, otherwise two
 * lines broken at the space where they are most even.
 *
 * @param description - The description.
 * @param width - The width of a line.
 * @param capHeight - The cap height of the description.
 * @returns The lines.
 */
export function breakLines(
  description: string,
  width: number,
  capHeight: number = DESCRIPTION_CAP_HEIGHTS[0],
): string[] {
  const measure = (line: string): number => setText(line, 'Regular', capHeight).width;
  const words = description.split(/\s+/).filter(word => word !== '');
  const text = words.join(' ');
  if (measure(text) <= width) return [text];
  let best: { lines: string[]; width: number } | undefined;
  for (let index = 1; index < words.length; index++) {
    const lines = [words.slice(0, index).join(' '), words.slice(index).join(' ')];
    const widest = Math.max(...lines.map(line => measure(line)));
    if (widest <= width && (best === undefined || widest < best.width)) best = { lines, width: widest };
  }
  if (best === undefined) {
    throw new Error(`The description "${description}" takes more than ${DESCRIPTION_LINES} lines; shorten it`);
  }
  return best.lines;
}

/**
 * Places the lockup by its height.
 *
 * @param height - The height.
 * @param x - The left edge.
 * @param y - The top edge.
 * @returns The path data and the width.
 */
function placeLockup(height: number, x: number, y: number): { path: string; width: number } {
  const [lx, ly, lw, lh] = artworks.lockup.viewBox;
  const scale = height / lh;
  return { path: formatPath(transformPath(lockupCommands, scale, x - lx * scale, y - ly * scale)), width: lw * scale };
}

/**
 * Renders a whole preview.
 *
 * @param ground - The color of the ground.
 * @param body - The elements on it.
 * @returns The SVG.
 */
function previewFile(ground: string, body: string): string {
  const rect = `<rect width="${PREVIEW.width}" height="${PREVIEW.height}" fill="${ground}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PREVIEW.width} ${PREVIEW.height}">${rect}${body}</svg>\n`;
}

/**
 * Breaks a name onto two lines where they are most even: after a space or a hyphen.
 *
 * @param name - The name.
 * @param capHeight - The cap height of the name.
 * @param widths - The width of the first line and of the second.
 * @returns The lines.
 */
export function breakName(name: string, capHeight: number, widths: readonly [number, number]): [string, string] {
  let best: { lines: [string, string]; width: number } | undefined;
  for (const match of name.matchAll(/[\s-]/g)) {
    const end = match.index + (match[0] === '-' ? 1 : 0);
    const lines: [string, string] = [name.slice(0, end).trimEnd(), name.slice(match.index + 1).trimStart()];
    const [first, second] = lines.map(line => setText(line, BRANDED_TITLE_WEIGHT, capHeight).width);
    if (first > widths[0] || second > widths[1]) continue;
    const width = Math.max(first, second);
    if (best === undefined || width < best.width) best = { lines, width };
  }
  if (best === undefined) throw new Error(`${name} is too long for a social preview; shorten the name`);
  return best.lines;
}

/**
 * Sets the name of a preview: the first cap height at which it fits one line, or two lines at the
 * last.
 *
 * @param name - The name.
 * @param branded - Whether the symbol stands before it.
 * @param width - The width of the text.
 * @returns The cap height, the lines, and where the text starts relative to the left margin.
 */
function fitName(
  name: string,
  branded: boolean,
  width: number,
): { capHeight: number; lines: string[]; indent: number } {
  const indent = (cap: number): number => (branded ? brandedTitle(name, cap).textX : 0);
  for (const cap of NAME_CAP_HEIGHTS) {
    if (indent(cap) + setText(name, BRANDED_TITLE_WEIGHT, cap).width <= width) {
      return { capHeight: cap, lines: [name], indent: indent(cap) };
    }
  }
  const smallest = NAME_CAP_HEIGHTS.at(-1) ?? 0;
  return {
    capHeight: smallest,
    lines: breakName(name, smallest, [width - indent(smallest), width - indent(smallest)]),
    indent: indent(smallest),
  };
}

/**
 * Removes emojis from a text, such as an emoji before a description on GitHub: the typefaces of
 * the brand have none, and social previews show none.
 *
 * @param text - The text.
 * @returns The text without emojis and with single spaces.
 */
export function withoutEmojis(text: string): string {
  return text
    .replaceAll(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|\u{FE0F}|\u{200D}|\u{20E3}/gu, '')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

/**
 * Renders the social preview of a project: its name, its description, and its address, left aligned.
 * A branded preview stands in white on C44, leads with the branded title, and centers the
 * block. A generic preview follows a theme of Primer, starts the block at the top, and carries the
 * lockup in the lower-right corner; the text moves up to keep the space above it free. Long names step down and break onto a second
 * line, long addresses step down; anything that still does not fit fails.
 *
 * @param input - The name, description, and address; emojis are left out.
 * @param style - The position, and for generic previews the theme and the lockup.
 * @returns The SVG.
 */
export function renderPreview(input: Project, style: PreviewStyle): string {
  const project = { ...input, name: withoutEmojis(input.name), description: withoutEmojis(input.description) };
  const right = PREVIEW.width - PREVIEW_MARGIN;
  const branded = style.position === 'branded';
  const name = fitName(project.name, branded, right - PREVIEW_MARGIN);
  const textX = PREVIEW_MARGIN + name.indent;
  const addressCap = ADDRESS_CAP_HEIGHTS.find(
    cap => textX + setCode(project.address, 'Medium', cap).width <= PREVIEW.width - ADDRESS_RIGHT_MARGIN,
  );
  if (addressCap === undefined) {
    throw new Error(`The address ${project.address} is too long for a social preview; shorten it`);
  }
  const descent = setCode(project.address, 'Medium', addressCap).bottom;

  // A branded block is centered, a little above the middle, and never starts higher than the top
  // margin. A generic block starts at the top margin and grows downward; the address with its
  // descenders keeps the space above the lockup free, for which the block may move up. A
  // description that does not fit steps down once.
  const corner = style.lockup ?? CORNER_LOCKUP;
  const { viewBox } = artworks.lockup;
  const cornerWidth = (viewBox[2] * corner.height) / viewBox[3];
  const cornerTop = PREVIEW.height - corner.inset - corner.height;
  const top = ascender(BRANDED_TITLE_WEIGHT, name.capHeight);
  const last = (name.lines.length - 1) * name.capHeight * NAME_LINE;
  let layout:
    | { descriptionCap: number; lines: string[]; first: number; step: number; address: number; baseline: number }
    | undefined;
  for (const cap of DESCRIPTION_CAP_HEIGHTS) {
    let broken: string[];
    try {
      broken = breakLines(project.description, right - textX, cap);
    } catch {
      continue;
    }
    // From the first baseline of the name: its lines, its cap height as space, the description, and the address.
    const start = last + name.capHeight + cap * 2;
    const lineStep = cap * DESCRIPTION_LINE;
    const end = start + (broken.length - 1) * lineStep + ADDRESS_SPACE;
    const line = branded
      ? Math.max(PREVIEW_TOP + top, (PREVIEW.height - end - descent - top) / 2 + top - OPTICAL_LIFT)
      : Math.min(PREVIEW_TOP + top, cornerTop - corner.free * corner.height - descent - end);
    if (line - top >= PREVIEW_MIN_TOP && line + end + descent <= PREVIEW.height - PREVIEW_MIN_BOTTOM) {
      layout = { descriptionCap: cap, lines: broken, first: start, step: lineStep, address: end, baseline: line };
      break;
    }
  }
  if (layout === undefined) {
    throw new Error(
      `${project.name} with its description does not fit a social preview; shorten the name or the description`,
    );
  }
  const { descriptionCap, lines, first, step, address, baseline } = layout;

  const description = lines.map((line, index) =>
    setText(line, 'Regular', descriptionCap, textX, baseline + first + index * step),
  );
  const code = setCode(project.address, 'Medium', addressCap, textX, baseline + address);
  const names = name.lines.map((line, index) =>
    setText(line, BRANDED_TITLE_WEIGHT, name.capHeight, textX, baseline + index * name.capHeight * NAME_LINE),
  );
  const texts = (fill: string, parts: readonly SetText[]): string =>
    parts.map(part => fillPath(part.path, fill, 'nonzero')).join('');

  if (branded) {
    const symbol = brandedTitle(project.name, name.capHeight, PREVIEW_MARGIN, baseline).symbol;
    return previewFile(
      COLORS.c44,
      fillPath(symbol, COLORS.white, 'evenodd') + texts(COLORS.white, [...names, ...description, code]),
    );
  }

  const theme = style.theme ?? 'light';
  const colors = primerColors(theme);
  const plate = placeLockup(corner.height, PREVIEW.width - corner.inset - cornerWidth, cornerTop);
  return previewFile(
    colors['bgColor-muted'],
    texts(colors['fgColor-default'], names) +
      texts(colors['fgColor-muted'], description) +
      fillPath(code.path, colors['fgColor-accent'], 'nonzero') +
      fillPath(plate.path, theme === 'light' ? COLORS.ink : COLORS.light, 'evenodd'),
  );
}

/**
 * The tones of the lockup on an independent project's own design: ink or light by the
 * ground, on pictures also white, never C44, with a contrast of at least 3:1
 * ([artwork](../../docs/artwork.md#colors)).
 */
export type CornerTone = 'ink' | 'light' | 'white';

/**
 * Returns where the lockup stands in the corner of a social preview, with its clear space.
 *
 * @returns The left edge, top edge, width, and height.
 */
export function cornerLockupBox(): [number, number, number, number] {
  const { viewBox } = artworks.lockup;
  const { height, inset } = CORNER_LOCKUP;
  const width = (viewBox[2] * height) / viewBox[3];
  const space = CLEAR_SPACE_SHARE * height;
  return [
    PREVIEW.width - inset - width - space,
    PREVIEW.height - inset - height - space,
    width + 2 * space,
    height + 2 * space,
  ];
}

/**
 * Renders the lockup alone in the corner of a transparent preview, to lay over an independent
 * project's own design.
 *
 * @param tone - The tone of the lockup.
 * @returns The SVG.
 */
export function renderLockupOverlay(tone: CornerTone): string {
  const { viewBox } = artworks.lockup;
  const width = (viewBox[2] * CORNER_LOCKUP.height) / viewBox[3];
  const plate = placeLockup(
    CORNER_LOCKUP.height,
    PREVIEW.width - CORNER_LOCKUP.inset - width,
    PREVIEW.height - CORNER_LOCKUP.inset - CORNER_LOCKUP.height,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PREVIEW.width} ${PREVIEW.height}">${fillPath(plate.path, COLORS[tone], 'evenodd')}</svg>\n`;
}

/**
 * The branded projects whose social previews this repository keeps until a generator makes them.
 */
export const BRANDED_PROJECTS: Readonly<Record<string, Project>> = {
  'simbo-github-profile': {
    name: 'Simbo’s GitHub Profile',
    description: 'The repository behind my GitHub profile.',
    address: 'github.com/simbo/simbo',
  },
  'simbo-website': {
    name: 'Simbo’s Website',
    description: 'My personal website.',
    address: 'simbo.de',
  },
  'simbo-brand': {
    name: 'Simbo’s Brand',
    description: 'The personal brand of Simon Lepel (Simbo).',
    address: 'github.com/simbo/brand',
  },
  'simbo-packages': {
    name: 'Simbo’s Packages',
    description: '📦 A monorepo for my npm packages.',
    address: 'github.com/simbo/packages',
  },
  'simbo-actions-actions': {
    name: 'Simbo’s Actions',
    description: 'The monorepo for all actions in this organization.',
    address: 'github.com/simbo-actions/actions',
  },
  'simbo-actions-profile': {
    name: 'Simbo’s Actions Profile',
    description: 'The repository behind the GitHub profile of this organization.',
    address: 'github.com/simbo-actions/.github',
  },
};

/**
 * The generic projects whose social previews this repository keeps until a generator makes them, in
 * the light theme of Primer.
 */
export const GENERIC_PROJECTS: Readonly<Record<string, Project>> = {
  'css-reset-and-normalize': {
    name: 'css-reset-and-normalize',
    description: 'A combination of css reset and normalize (available in CSS, SCSS, Stylus and LESS).',
    address: 'github.com/simbo/css-reset-and-normalize',
  },
};

/**
 * The independent projects whose social previews this repository keeps until a generator makes them:
 * their own pictures in `graphics/source/pictures/`, and the tone of the lockup laid over them.
 */
export const INDEPENDENT_PROJECTS: Readonly<Record<string, { picture: string; tone: CornerTone }>> = {
  magawa: { picture: 'magawa.webp', tone: 'light' },
};

/**
 * Renders the SVG files of the graphics.
 *
 * @returns The files by path relative to `graphics/`.
 */
export function renderGraphics(): Record<string, string> {
  const files: Record<string, string> = { 'readme/showcase.svg': renderShowcase() };
  for (const [file, project] of Object.entries(BRANDED_PROJECTS)) {
    files[`github-social-previews/${file}.svg`] = renderPreview(project, { position: 'branded' });
  }
  for (const [file, project] of Object.entries(GENERIC_PROJECTS)) {
    files[`github-social-previews/generic/${file}.svg`] = renderPreview(project, { position: 'generic' });
  }
  return files;
}
