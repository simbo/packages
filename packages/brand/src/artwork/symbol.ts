import { PHI, rad } from './geometry.ts';
import type { Point } from './geometry.types.ts';
import type { Command } from './path.types.ts';

/**
 * The stroke of the wordmark, the unit of every measure.
 */
export const STROKE = 20;

/**
 * The radius of the disc: 4 strokes.
 */
export const RADIUS = 4 * STROKE;

/**
 * The gap across the cut: 1.2 strokes.
 */
export const GAP = 1.2 * STROKE;

/**
 * The shift along the cut: the gap times the golden ratio.
 */
export const SHIFT = PHI * GAP;

/**
 * The direction of the cut, 23° left of the vertical, from top left to bottom right.
 */
export const CUT: Point = [Math.cos(rad(-67)), -Math.sin(rad(-67))];

/**
 * The normal of the cut, toward the right half.
 */
export const NORMAL: Point = [CUT[1], -CUT[0]];

/**
 * How far the right half moves from the center; the left half moves the opposite way.
 */
export const HALF_OFFSET: Point = [
  (SHIFT / 2) * CUT[0] + (GAP / 2) * NORMAL[0],
  (SHIFT / 2) * CUT[1] + (GAP / 2) * NORMAL[1],
];

/**
 * Half the width and half the height of the symbol: its outer point and its chord ends.
 */
export const SYMBOL_EXTENTS: Point = [HALF_OFFSET[0] + RADIUS, RADIUS * CUT[1] + HALF_OFFSET[1]];

/**
 * Returns the three points of a half: the upper chord end, the outer point, and the lower chord end.
 *
 * @param side - `1` for the right half, `-1` for the left half, its point mirror.
 * @returns The three points.
 */
export function halfPoints(side: 1 | -1): [Point, Point, Point] {
  const point = (v: Point): Point => [side * (v[0] + HALF_OFFSET[0]), side * (v[1] + HALF_OFFSET[1])];
  return [
    point([-RADIUS * CUT[0], -RADIUS * CUT[1]]),
    point([RADIUS * NORMAL[0], RADIUS * NORMAL[1]]),
    point([RADIUS * CUT[0], RADIUS * CUT[1]]),
  ];
}

/**
 * Returns the symbol as path commands: each half as two 90° arcs and a straight edge.
 *
 * @returns The commands, centered on the origin.
 */
export function symbolCommands(): Command[] {
  return ([1, -1] as const).flatMap((side): Command[] => {
    const [start, outer, end] = halfPoints(side);
    return [['M', ...start], ['A', RADIUS, RADIUS, 0, 0, 1, ...outer], ['A', RADIUS, RADIUS, 0, 0, 1, ...end], ['Z']];
  });
}
