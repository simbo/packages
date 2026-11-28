import { PHI, rad } from './geometry.ts';
import {
  CUT,
  GAP,
  HALF_OFFSET,
  halfPoints,
  NORMAL,
  RADIUS,
  SHIFT,
  STROKE,
  SYMBOL_EXTENTS,
  symbolCommands,
} from './symbol.ts';

const dot = (a: readonly number[], b: readonly number[]): number =>
  (a[0] ?? 0) * (b[0] ?? 0) + (a[1] ?? 0) * (b[1] ?? 0);

describe('symbol', () => {
  it('measures in strokes of the wordmark', () => {
    expect(STROKE).toBe(20);
    expect(RADIUS).toBe(4 * STROKE);
    expect(GAP).toBeCloseTo(1.2 * STROKE, 12);
  });

  it('shifts the halves by the gap times the golden ratio', () => {
    expect(SHIFT / GAP).toBeCloseTo(PHI, 12);
    expect(SHIFT / STROKE).toBeCloseTo(1.942, 3);
  });

  it('cuts 23° left of the vertical', () => {
    expect(Math.atan2(CUT[0], CUT[1])).toBeCloseTo(rad(23), 12);
    expect(dot(CUT, NORMAL)).toBeCloseTo(0, 12);
  });

  it('moves each half by half the shift along the cut and half the gap across it', () => {
    expect(dot(HALF_OFFSET, CUT)).toBeCloseTo(SHIFT / 2, 12);
    expect(dot(HALF_OFFSET, NORMAL)).toBeCloseTo(GAP / 2, 12);
  });

  it('builds the left half as the point mirror of the right half', () => {
    const right = halfPoints(1);
    const left = halfPoints(-1);
    for (const [index, point] of right.entries()) {
      expect(left[index]?.[0]).toBeCloseTo(-point[0], 12);
      expect(left[index]?.[1]).toBeCloseTo(-point[1], 12);
    }
  });

  it('has its extents at the outer point and the chord ends', () => {
    const [start, outer, end] = halfPoints(1);
    expect(outer[0]).toBeCloseTo(SYMBOL_EXTENTS[0] - RADIUS + RADIUS * NORMAL[0], 12);
    expect(end[1]).toBeCloseTo(SYMBOL_EXTENTS[1], 12);
    expect(start[1]).toBeLessThan(end[1]);
    expect(2 * SYMBOL_EXTENTS[0]).toBeCloseTo(197.27, 2);
    expect(2 * SYMBOL_EXTENTS[1]).toBeCloseTo(173.65, 2);
  });

  it('draws each half as two arcs of the disc and a straight edge', () => {
    const commands = symbolCommands();
    expect(commands.map(([letter]) => letter).join('')).toBe('MAAZMAAZ');
    const arcs = commands.filter(([letter]) => letter === 'A');
    expect(arcs).toHaveLength(4);
    for (const arc of arcs) expect(arc.slice(1, 6)).toEqual([RADIUS, RADIUS, 0, 0, 1]);
  });
});
