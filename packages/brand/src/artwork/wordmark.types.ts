import type { Point } from './geometry.types.ts';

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
 * A cubic Bézier segment by its start, its two control points, and its end.
 */
export type Segment = readonly [Point, Point, Point, Point];
