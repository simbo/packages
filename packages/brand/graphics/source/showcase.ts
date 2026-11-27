import { readFile } from 'node:fs/promises';

import { buildArtworks, COLORS, LOCKUP_SCALE, LOCKUP_SPACE } from '../../artwork/source/artwork.ts';
import { WORDMARK_SOURCE } from '../../artwork/source/build.ts';
import { formatList, PHI, rad, round, type Point } from '../../artwork/source/geometry.ts';
import {
  CUT,
  GAP,
  HALF_OFFSET,
  halfPoints,
  NORMAL,
  RADIUS,
  STROKE,
  SYMBOL_EXTENTS,
} from '../../artwork/source/symbol.ts';
import { I_DOT, LOWER, O_RADIUS, UPPER, wordmarkCommands } from '../../artwork/source/wordmark.ts';

import { primerColors } from './primer.ts';
import { setCode } from './text.ts';

/**
 * The lines of the wordmark: the ascender of the `b`, the x-height, and the baseline.
 */
const ASCENDER = 52;
const X_HEIGHT = 100;
const BASELINE = 200;

/**
 * Where the letters of the wordmark start and end, measured from the artwork.
 */
export const LETTERS = [
  ['s', 20.2, 99.24],
  ['i', 119.24, 139.24],
  ['m', 163.24, 327.24],
  ['b', 349.24, 454.24],
  ['o', 468.24, 573.24],
] as const;

/**
 * The inner corner of the top terminal of the `s`, where its 23° cut runs through.
 */
const S_CUT: Point = [76.05, 125.93];

/**
 * The end of the bottom terminal of the `s`, 5° before the horizontal.
 */
const S_END: Point = [30.11, 171.2];

/**
 * The circles of the round forms by their outer radius, taken from the wordmark: the two arches of
 * the `m`, 1.5 above the x-height, and the bowl of the `b` and the `o`, 3 above and 2 below.
 */
export const ROUND_FORMS = [
  [209.24, 144.5, 46],
  [281.24, 144.5, 46],
  [401.74, BASELINE + 2 - O_RADIUS, O_RADIUS],
  [520.74, BASELINE + 2 - O_RADIUS, O_RADIUS],
] as const;

/**
 * The cap height of the labels.
 */
const LABEL = 9.75;

/**
 * The baseline of the label of the right angle between the cuts, just above the baseline of the wordmark.
 */
const RIGHT_ANGLE_LABEL = BASELINE - 5;

const word = wordmarkCommands(await readFile(WORDMARK_SOURCE, 'utf8'));

const GUIDE = `fill="none" stroke="${COLORS.c44}" stroke-width="1" vector-effect="non-scaling-stroke"`;
const DASHED = `${GUIDE} stroke-dasharray="4 3"`;

/**
 * The lockup in ink or light, the labels in the muted text color of Primer, both by the color scheme.
 */
const MUTED = { light: primerColors('light')['fgColor-muted'], dark: primerColors('dark')['fgColor-muted'] } as const;
const STYLE = `<style>svg{color:${COLORS.ink}}.label{fill:${MUTED.light}}@media (prefers-color-scheme:dark){svg{color:${COLORS.light}}.label{fill:${MUTED.dark}}}</style>`;

/**
 * Renders a straight guide.
 *
 * @param from - The start.
 * @param to - The end.
 * @param dashed - Whether the guide is dashed.
 * @returns The path element.
 */
function line(from: Point, to: Point, dashed = false): string {
  return `<path d="M${round(from[0])},${round(from[1])} L${round(to[0])},${round(to[1])}" ${dashed ? DASHED : GUIDE}/>`;
}

/**
 * The cap height of a subscript and how far it sits below the baseline.
 */
const SUBSCRIPT = { capHeight: LABEL * 0.7, drop: 2.5 } as const;

/**
 * Renders a label in Fira Code as outlines, in the muted text color of Primer. A character after `_` is
 * set as a subscript, such as the `o` in `r_o`.
 *
 * @param text - The label.
 * @param at - Where it stands.
 * @param align - Where the point is: at the start, the middle, or the end of the label.
 * @returns The path element.
 */
function label(text: string, at: Point, align: 'start' | 'middle' | 'end' = 'start'): string {
  const runs = text.split(/_(.)/).map((run, index) => ({ run, sub: index % 2 === 1 }));
  const set = (run: string, sub: boolean, start = 0): ReturnType<typeof setCode> =>
    setCode(run, 'Regular', sub ? SUBSCRIPT.capHeight : LABEL, start, at[1] + (sub ? SUBSCRIPT.drop : 0));
  const width = runs.reduce((sum, { run, sub }) => sum + (run === '' ? 0 : set(run, sub).width), 0);
  let x = align === 'start' ? at[0] : align === 'middle' ? at[0] - width / 2 : at[0] - width;
  const paths: string[] = [];
  for (const { run, sub } of runs) {
    if (run === '') continue;
    const outlines = set(run, sub, x);
    paths.push(outlines.path);
    x += outlines.width;
  }
  return `<path class="label" d="${paths.join(' ')}"/>`;
}

/**
 * Renders an arc between two directions around a center.
 *
 * @param center - The center.
 * @param radius - The radius.
 * @param from - The start angle, in degrees, counterclockwise from the right on screen.
 * @param to - The end angle.
 * @returns The path element.
 */
function arc(center: Point, radius: number, from: number, to: number): string {
  const point = (angle: number): Point => [
    center[0] + radius * Math.cos(rad(angle)),
    center[1] - radius * Math.sin(rad(angle)),
  ];
  const [x0, y0] = point(from);
  const [x1, y1] = point(to);
  const sweep = to > from ? 0 : 1;
  return `<path d="M${round(x0)},${round(y0)} A${radius},${radius} 0 0 ${sweep} ${round(x1)},${round(y1)}" ${GUIDE}/>`;
}

/**
 * Renders a dimension: a line with ticks at both ends and a label.
 *
 * @param from - The start.
 * @param to - The end.
 * @param text - The label, below the middle.
 * @returns The elements.
 */
function dimension(from: Point, to: Point, text: string): string {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  const tick: Point = [(-dy / length) * 3, (dx / length) * 3];
  const ticks = [from, to].map(p => line([p[0] - tick[0], p[1] - tick[1]], [p[0] + tick[0], p[1] + tick[1]])).join('');
  const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + LABEL + 5];
  return line(from, to) + ticks + label(text, middle, 'middle');
}

/**
 * Renders the showcase of the artwork for the README: the lockup with the construction behind it,
 * the measures of the symbol, the cut and terminals of the `s`, the lines and the spacing of the
 * wordmark.
 *
 * @returns The SVG.
 */
export function renderShowcase(): string {
  const lockup = buildArtworks(word).lockup;
  const scale = LOCKUP_SCALE;
  const right = SYMBOL_EXTENTS[0];
  const center: Point = [20 - LOCKUP_SPACE - right * scale, 126];
  const at = (p: Point): Point => [center[0] + p[0] * scale, center[1] + p[1] * scale];
  const left = lockup.viewBox[0];
  const end = LETTERS[4][2];
  const parts: string[] = [];

  // The lines of the wordmark.
  for (const [y, name] of [
    [ASCENDER, 'ascender'],
    [X_HEIGHT, `x-height ${X_HEIGHT}`],
    [BASELINE, 'baseline'],
  ] as const) {
    parts.push(line([left - 24, y], [end + 24, y], y !== BASELINE), label(name, [end + 36, y + LABEL / 2]));
  }

  // The symbol: two discs, the cut and the vertical, the angle, the radius, the gap, and the shift.
  const halves = ([1, -1] as const).map(side => at([side * HALF_OFFSET[0], side * HALF_OFFSET[1]]));
  for (const half of halves) {
    parts.push(`<circle cx="${round(half[0])}" cy="${round(half[1])}" r="${round(RADIUS * scale)}" ${DASHED}/>`);
  }
  const reach = (RADIUS + 34) * scale;
  parts.push(
    line(
      [center[0] - CUT[0] * reach, center[1] - CUT[1] * reach],
      [center[0] + CUT[0] * reach, center[1] + CUT[1] * reach],
    ),
    // The vertical ends above the label of the right angle, which would otherwise cross it.
    line([center[0], center[1] - reach], [center[0], RIGHT_ANGLE_LABEL - LABEL - 4], true),
    arc(center, reach + 2, 90, 113),
    label('23°', [center[0] - 16, center[1] - reach - 4], 'end'),
  );
  const [rightHalf] = halves;
  const outer = at(halfPoints(1)[1]);
  parts.push(line(rightHalf, outer), label(`r ${RADIUS}`, [outer[0] + 6, outer[1] + LABEL / 2]));
  // The gap across the cut, below the discs, and the shift between the upper chord ends of the
  // halves, along the cut above the right half.
  const project = (p: Point, axis: Point): number => p[0] * axis[0] + p[1] * axis[1];
  const gapAlong = RADIUS + 22;
  const gapFrom = at([CUT[0] * gapAlong - NORMAL[0] * (GAP / 2), CUT[1] * gapAlong - NORMAL[1] * (GAP / 2)]);
  const gapTo = at([CUT[0] * gapAlong + NORMAL[0] * (GAP / 2), CUT[1] * gapAlong + NORMAL[1] * (GAP / 2)]);
  const leftTop = halfPoints(-1)[2];
  const rightTop = halfPoints(1)[0];
  const aside = GAP / 2 + 56;
  const onShift = (p: Point): Point => {
    const t = project(p, CUT);
    return [CUT[0] * t + NORMAL[0] * aside, CUT[1] * t + NORMAL[1] * aside];
  };
  const shiftFrom = at(onShift(leftTop));
  const shiftTo = at(onShift(rightTop));
  parts.push(
    dimension(gapFrom, gapTo, ''),
    label(`gap ${GAP}`, [Math.min(gapFrom[0], gapTo[0]) - 4, Math.max(gapFrom[1], gapTo[1]) + 16], 'end'),
    line(at(rightTop), [shiftTo[0] + NORMAL[0] * 4, shiftTo[1] + NORMAL[1] * 4], true),
    line(
      at([leftTop[0] + NORMAL[0] * GAP, leftTop[1] + NORMAL[1] * GAP]),
      [shiftFrom[0] + NORMAL[0] * 4, shiftFrom[1] + NORMAL[1] * 4],
      true,
    ),
    dimension(shiftFrom, shiftTo, ''),
    label('shift = gap × φ', [Math.max(shiftFrom[0], shiftTo[0]) + 6, Math.min(shiftFrom[1], shiftTo[1])]),
  );

  // The s: its top cut at 23°, perpendicular to the cut of the symbol, and its bottom terminal at 5°.
  const sDirection: Point = [Math.cos(rad(23)), -Math.sin(rad(23))];
  const meet = (() => {
    // Where the cut of the s, extended, crosses the cut of the symbol.
    const [px, py] = S_CUT;
    const det = sDirection[0] * CUT[1] - sDirection[1] * CUT[0];
    const t = ((center[0] - px) * CUT[1] - (center[1] - py) * CUT[0]) / det;
    return [px + sDirection[0] * t, py + sDirection[1] * t] as Point;
  })();
  parts.push(
    line(
      [meet[0] - sDirection[0] * 6, meet[1] - sDirection[1] * 6],
      [S_CUT[0] + sDirection[0] * 46, S_CUT[1] + sDirection[1] * 46],
    ),
    line([S_CUT[0], S_CUT[1]], [S_CUT[0] + 38, S_CUT[1]], true),
    arc(S_CUT, 30, 0, 23),
    label('23°', [(LETTERS[0][2] + LETTERS[1][1]) / 2 - 3, S_CUT[1] + 16], 'middle'),
  );
  const corner = 7;
  const a: Point = [meet[0] + sDirection[0] * corner, meet[1] + sDirection[1] * corner];
  const b: Point = [meet[0] - CUT[0] * corner, meet[1] - CUT[1] * corner];
  const c: Point = [a[0] - CUT[0] * corner, a[1] - CUT[1] * corner];
  parts.push(
    `<path d="M${round(a[0])},${round(a[1])} L${round(c[0])},${round(c[1])} L${round(b[0])},${round(b[1])}" ${GUIDE}/>`,
    label('90°', [meet[0] - 5, RIGHT_ANGLE_LABEL], 'end'),
  );
  // The 8 of the s: two ellipses, the lower one 1.1 times the upper. The bottom terminal ends 5°
  // before the horizontal, measured on the lower ellipse from its center.
  for (const ellipse of [UPPER, LOWER]) {
    parts.push(
      `<ellipse cx="${ellipse.cx}" cy="${round(ellipse.cy)}" rx="${ellipse.rx}" ry="${ellipse.ry}" ${DASHED}/>`,
    );
  }
  const lowerCenter: Point = [LOWER.cx, LOWER.cy];
  const toEnd: Point = [S_END[0] - lowerCenter[0], S_END[1] - lowerCenter[1]];
  const endReach = 58 / Math.hypot(...toEnd);
  const endAngle = (Math.atan2(-toEnd[1], toEnd[0]) * 180) / Math.PI;
  parts.push(
    line(lowerCenter, [lowerCenter[0] - 58, lowerCenter[1]], true),
    line(lowerCenter, [lowerCenter[0] + toEnd[0] * endReach, lowerCenter[1] + toEnd[1] * endReach]),
    arc(lowerCenter, 50, 180, endAngle + 360),
    label('5°', [lowerCenter[0] - 60, lowerCenter[1] + 12], 'end'),
  );

  // The round forms on the center line of the stroke, like the 8 of the s: the arches of the m, the
  // bowl of the b, and the o.
  for (const [cx, cy, r] of ROUND_FORMS) {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${round(r - STROKE / 2)}" ${DASHED}/>`);
  }

  // The dot of the i: a quarter of the o, its center on the golden section of the ascender space.
  const dot: Point = [I_DOT.cx, I_DOT.cy];
  parts.push(
    `<circle cx="${round(dot[0])}" cy="${round(dot[1])}" r="${round(I_DOT.r)}" ${DASHED}/>`,
    line([dot[0], dot[1]], [dot[0], X_HEIGHT], true),
    line([dot[0] - 20, dot[1]], [dot[0] + 20, dot[1]], true),
    label('48 / φ', [dot[0] + I_DOT.r + 4, X_HEIGHT - 10]),
    label('⌀ r_o / 2', [dot[0] + 18, dot[1] - 8]),
  );

  // The stroke, on the stem of the i, and the overshoot of the o.
  const oRight = LETTERS[4][2];
  parts.push(
    dimension([LETTERS[3][1], ASCENDER + 14], [LETTERS[3][1] + STROKE, ASCENDER + 14], ''),
    label(`stroke ${STROKE}`, [LETTERS[3][1] + STROKE + 8, ASCENDER + 14 + LABEL / 2]),
    line([oRight - 52, X_HEIGHT - 3], [oRight + 6, X_HEIGHT - 3], true),
    label('+3', [oRight + 8, X_HEIGHT - 5]),
    line([oRight - 52, BASELINE + 2], [oRight + 6, BASELINE + 2], true),
    label('−2', [oRight + 8, BASELINE + 9]),
  );

  // The outer radius of the o, which recurs as the lockup space and in the dot of the i.
  const oCenter: Point = [(LETTERS[4][1] + LETTERS[4][2]) / 2, BASELINE + 2 - O_RADIUS];
  parts.push(
    dimension(oCenter, [LETTERS[4][2], oCenter[1]], ''),
    label(`r_o = ${O_RADIUS}`, [LETTERS[4][2] + 6, oCenter[1] + LABEL / 2]),
  );

  // The units, in which every measure is given, and the spacing: symbol to s, and between the letters.
  const below = BASELINE + 26;
  parts.push(
    label('x-height = 100 units', [left - 64, BASELINE + 56]),
    label(`φ = ${PHI.toFixed(3)}`, [left - 64, BASELINE + 73]),
    dimension([center[0] + right * scale, below], [20, below], 'r_o'),
  );
  for (let index = 0; index < LETTERS.length - 1; index++) {
    const from = LETTERS[index]?.[2] ?? 0;
    const to = LETTERS[index + 1]?.[1] ?? 0;
    const space = String(round(to - from));
    parts.push(dimension([from, below], [to, below], space));
  }

  const viewBox = [left - 70, ASCENDER - 64, end - left + 230, BASELINE - ASCENDER + 150];
  const art = `<path fill="currentColor" fill-rule="evenodd" d="${lockup.path}"/>`;
  // One pixel per unit, so pages show it at a known size.
  const size = `width="${Math.round(viewBox[2] ?? 0)}" height="${Math.round(viewBox[3] ?? 0)}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${formatList(viewBox.map(value => round(value)))}">${STYLE}${art}${parts.join('')}</svg>\n`;
}
