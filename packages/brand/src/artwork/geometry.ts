/**
 * A point or a vector as x and y.
 */
export type Point = readonly [number, number];

/**
 * The golden ratio.
 */
export const PHI = (1 + Math.sqrt(5)) / 2;

/**
 * Converts degrees to radians.
 *
 * @param degrees - The angle in degrees.
 * @returns The angle in radians.
 */
export function rad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Rounds a coordinate to two decimals, without a negative zero.
 *
 * @param value - The value to round.
 * @returns The rounded value.
 */
export function round(value: number): number {
  const rounded = Number(value.toFixed(2));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Formats numbers as a rounded, space-separated list, as in a view box.
 *
 * @param values - The numbers to format.
 * @returns The formatted list.
 */
export function formatList(values: readonly number[]): string {
  return values.map(value => round(value)).join(' ');
}
