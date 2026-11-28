import { PHI, rad, type Point } from './geometry.ts';
import { parsePath, type Command } from './path.ts';
import { STROKE } from './symbol.ts';

/**
 * The right edge of the `o`.
 */
export const WORDMARK_RIGHT = 573.24;

/**
 * The outer radius of the `o`: half its height of 105, the x-height and its overshoots.
 */
export const O_RADIUS = 52.5;

/**
 * The dot of the `i`: a quarter of the `o` across, centered over the stem, its center on the golden
 * section of the space between the x-height and the ascender of the `b`.
 */
export const I_DOT = { cx: 129.24, cy: 100 - 48 / PHI, r: O_RADIUS / 4 } as const;

/**
 * The width of a straight stroke on each side of the center line.
 */
const HALF = STROKE / 2;

/**
 * An ellipse by its center and radii.
 */
export interface Ellipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/**
 * The upper ellipse of the `s`.
 */
export const UPPER: Ellipse = { cx: 59.62, cy: 125.71, rx: 26.93, ry: 20.71 };

/**
 * The lower ellipse of the `s`, tangent to the upper one; the source differs by 0.01.
 */
export const LOWER: Ellipse = { cx: 59.62, cy: UPPER.cy + UPPER.ry + 22.79, rx: 29.62, ry: 22.79 };

/**
 * Where the bottom terminal ends, 5° before the horizontal.
 */
const END_ANGLE = Math.atan2((171.2 - 169.22) / LOWER.ry, (30.11 - LOWER.cx) / LOWER.rx);

/**
 * The upper arc runs from 0° back to -270°, the lower arc from -90° to the end.
 */
const UPPER_END = rad(-270);
const LOWER_START = rad(-90);
const UPPER_LENGTH = Math.abs(UPPER_END);
const LOWER_LENGTH = END_ANGLE - LOWER_START;

/**
 * Where the center line passes from the upper to the lower arc, as a parameter in 0 to 1.
 */
export const SPLIT = UPPER_LENGTH / (UPPER_LENGTH + LOWER_LENGTH);

/**
 * The number of Bézier segments per arc and side.
 */
const SEGMENTS = 16;

/**
 * Returns a point on the center line of the `s`.
 *
 * @param s - The parameter, from 0 at the top terminal to 1 at the bottom terminal.
 * @returns The point.
 */
export function centerLine(s: number): Point {
  if (s <= SPLIT) {
    const upper = (s / SPLIT) * UPPER_END;
    return [UPPER.cx + UPPER.rx * Math.cos(upper), UPPER.cy + UPPER.ry * Math.sin(upper)];
  }
  const angle = LOWER_START + ((s - SPLIT) / (1 - SPLIT)) * LOWER_LENGTH;
  return [LOWER.cx + LOWER.rx * Math.cos(angle), LOWER.cy + LOWER.ry * Math.sin(angle)];
}

/**
 * Returns the unit tangent of the center line.
 *
 * @param s - The parameter on the center line.
 * @returns The tangent in the direction of travel.
 */
function tangent(s: number): Point {
  const h = 1e-6;
  const a = centerLine(s - h);
  const b = centerLine(s + h);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  return [dx / length, dy / length];
}

/**
 * Returns a point on one edge of the stroke.
 *
 * @param s - The parameter on the center line.
 * @param side - `1` for the edge left of the direction of travel on screen, `-1` for the right one.
 * @returns The point on the edge.
 */
export function strokeEdge(s: number, side: number): Point {
  const c = centerLine(s);
  const t = tangent(s);
  return [c[0] + side * HALF * t[1], c[1] - side * HALF * t[0]];
}

/**
 * A cubic Bézier segment by its start, its two control points, and its end.
 */
type Segment = readonly [Point, Point, Point, Point];

/**
 * Fits cubic Bézier segments to one edge of the stroke between two parameters.
 *
 * @param s0 - The start parameter.
 * @param s1 - The end parameter.
 * @param side - The edge, see {@link strokeEdge}.
 * @param count - The number of segments.
 * @returns The segments.
 */
export function fitEdge(s0: number, s1: number, side: number, count: number): Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < count; index++) {
    const a = s0 + ((s1 - s0) * index) / count;
    const b = s0 + ((s1 - s0) * (index + 1)) / count;
    const ds = b - a;
    const p0 = strokeEdge(a, side);
    const p3 = strokeEdge(b, side);
    const e = ds * 1e-4;
    // One-sided derivatives inside the segment, so the change of speed where
    // the two arcs meet does not leak in.
    const q0 = strokeEdge(a + e, side);
    const q3 = strokeEdge(b - e, side);
    const d0: Point = [(q0[0] - p0[0]) / e, (q0[1] - p0[1]) / e];
    const d3: Point = [(p3[0] - q3[0]) / e, (p3[1] - q3[1]) / e];
    const c1: Point = [p0[0] + (d0[0] * ds) / 3, p0[1] + (d0[1] * ds) / 3];
    const c2: Point = [p3[0] - (d3[0] * ds) / 3, p3[1] - (d3[1] * ds) / 3];
    segments.push([p0, c1, c2, p3]);
  }
  return segments;
}

/**
 * Measures how far fitted segments stray from the exact edge of the stroke.
 *
 * @param s0 - The start parameter.
 * @param s1 - The end parameter.
 * @param side - The edge, see {@link strokeEdge}.
 * @param count - The number of segments.
 * @returns The largest distance, in wordmark units.
 */
export function fitError(s0: number, s1: number, side: number, count: number): number {
  let error = 0;
  for (const [index, [p0, c1, c2, p3]] of fitEdge(s0, s1, side, count).entries()) {
    const a = s0 + ((s1 - s0) * index) / count;
    const ds = (s1 - s0) / count;
    for (let k = 1; k < 10; k++) {
      const t = k / 10;
      const m = 1 - t;
      const x = m ** 3 * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t ** 3 * p3[0];
      const y = m ** 3 * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t ** 3 * p3[1];
      let best = Infinity;
      for (let j = -50; j <= 50; j++) {
        const r = strokeEdge(a + ds * (t + j / 500), side);
        best = Math.min(best, Math.hypot(x - r[0], y - r[1]));
      }
      error = Math.max(error, best);
    }
  }
  return error;
}

/**
 * The y of the 23° line that cuts the top terminal, through its inner corner.
 *
 * @param x - The x on the line.
 * @returns The y on the line.
 */
function cutY(x: number): number {
  return 125.93 - (x - 76.05) * Math.tan(rad(23));
}

/**
 * Finds where an edge of the stroke crosses the cut of the top terminal.
 *
 * @param side - The edge, see {@link strokeEdge}.
 * @returns The parameter of the crossing.
 */
export function cutCrossing(side: number): number {
  const below = (s: number): number => strokeEdge(s, side)[1] - cutY(strokeEdge(s, side)[0]);
  if (below(0) <= 0) return 0;
  let low = 0;
  let high = 0.2;
  for (let index = 0; index < 60; index++) {
    const middle = (low + high) / 2;
    if (below(middle) > 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * The edge on the outside at the top terminal: the one with the larger x.
 */
export const OUTER_SIDE = strokeEdge(0, 1)[0] > strokeEdge(0, -1)[0] ? 1 : -1;

/**
 * Returns the outline of the `s`: the outer edge, the square bottom terminal,
 * the inner edge back, and the 23° cut of the top terminal.
 *
 * @returns The commands of the closed outline.
 */
export function sOutline(): Command[] {
  const start = cutCrossing(OUTER_SIDE);
  const end = cutCrossing(-OUTER_SIDE);
  const curves = (s0: number, s1: number, side: number): Command[] =>
    fitEdge(s0, s1, side, SEGMENTS).map(([, c1, c2, p3]): Command => ['C', ...c1, ...c2, ...p3]);
  return [
    ['M', ...strokeEdge(start, OUTER_SIDE)],
    ...curves(start, SPLIT, OUTER_SIDE),
    ...curves(SPLIT, 1, OUTER_SIDE),
    ['L', ...strokeEdge(1, -OUTER_SIDE)],
    ...curves(1, SPLIT, -OUTER_SIDE),
    ...curves(SPLIT, end, -OUTER_SIDE),
    ['Z'],
  ];
}

/**
 * Returns the wordmark as filled outlines.
 *
 * @param source - The SVG of the wordmark with stroke 20: its letters as a filled
 * path, its `s` as a stroke.
 * @returns The commands of all letters.
 */
export function wordmarkCommands(source: string): Command[] {
  const letters = /fill-rule="evenodd" d="([^"]+)"/.exec(source)?.[1];
  if (letters === undefined) throw new Error('The wordmark source has no filled letters');
  return [...withoutDot(parsePath(letters)), ...dotCommands(), ...sOutline()];
}

/**
 * Leaves out the dot of the `i` from the letters of the source: the subpath above the x-height
 * that is not the stem of the `b`.
 *
 * @param commands - The commands of the letters.
 * @returns The commands without the dot.
 */
function withoutDot(commands: readonly Command[]): Command[] {
  const subpaths: Command[][] = [];
  for (const command of commands) {
    if (command[0] === 'M' || subpaths.length === 0) subpaths.push([]);
    subpaths.at(-1)?.push(command);
  }
  return subpaths
    .filter(subpath => {
      const [, x, y] = subpath[0] ?? [];
      return !(typeof x === 'number' && typeof y === 'number' && y < 100 && x > 100 && x < 150);
    })
    .flat();
}

/**
 * Returns the dot of the `i` as two half circles.
 *
 * @returns The commands of the dot.
 */
export function dotCommands(): Command[] {
  const { cx, cy, r } = I_DOT;
  return [['M', cx - r, cy], ['A', r, r, 0, 1, 0, cx + r, cy], ['A', r, r, 0, 1, 0, cx - r, cy], ['Z']];
}
