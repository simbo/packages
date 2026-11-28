import { PHI, rad } from './geometry.ts';
import { STROKE } from './symbol.ts';
import {
  centerLine,
  cutCrossing,
  dotCommands,
  fitError,
  I_DOT,
  O_RADIUS,
  OUTER_SIDE,
  sOutline,
  SPLIT,
  strokeEdge,
  wordmarkCommands,
} from './wordmark.ts';

describe('the s of the wordmark', () => {
  it('passes from the upper to the lower ellipse without a step', () => {
    expect(SPLIT).toBeGreaterThan(0);
    expect(SPLIT).toBeLessThan(1);
    const before = centerLine(SPLIT);
    const after = centerLine(SPLIT + 1e-12);
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(1e-6);
  });

  it('keeps both edges half a stroke from the center line', () => {
    for (const s of [0, 0.1, 0.3, SPLIT, 0.7, 1]) {
      const center = centerLine(s);
      for (const side of [1, -1]) {
        const edge = strokeEdge(s, side);
        expect(Math.hypot(edge[0] - center[0], edge[1] - center[1])).toBeCloseTo(STROKE / 2, 6);
      }
    }
  });

  it('fits the edges with Bézier curves within 0.011 units', () => {
    const start = cutCrossing(OUTER_SIDE);
    const end = cutCrossing(-OUTER_SIDE);
    expect(fitError(start, SPLIT, OUTER_SIDE, 16)).toBeLessThan(0.011);
    expect(fitError(SPLIT, 1, OUTER_SIDE, 16)).toBeLessThan(0.011);
    expect(fitError(1, SPLIT, -OUTER_SIDE, 16)).toBeLessThan(0.011);
    expect(fitError(SPLIT, end, -OUTER_SIDE, 16)).toBeLessThan(0.011);
  });

  it('cuts the top terminal along the 23° line', () => {
    const outer = strokeEdge(cutCrossing(OUTER_SIDE), OUTER_SIDE);
    const inner = strokeEdge(cutCrossing(-OUTER_SIDE), -OUTER_SIDE);
    const angle = Math.atan2(inner[1] - outer[1], outer[0] - inner[0]);
    expect(Math.abs(angle)).toBeCloseTo(rad(23), 2);
  });

  it('closes its outline', () => {
    const outline = sOutline();
    expect(outline[0]?.[0]).toBe('M');
    expect(outline.at(-1)).toEqual(['Z']);
    expect(outline.filter(([letter]) => letter === 'C')).toHaveLength(64);
  });
});

describe('wordmarkCommands', () => {
  it('combines the filled letters with the dot of the i and the outlined s', () => {
    const commands = wordmarkCommands('<path fill-rule="evenodd" d="M1,2 H3 V4 Z"/>');
    expect(commands.slice(0, 4)).toEqual([['M', 1, 2], ['H', 3], ['V', 4], ['Z']]);
    expect(commands.length).toBe(4 + dotCommands().length + sOutline().length);
  });

  it('replaces the dot of the source with the dot from its rule', () => {
    const source = '<path fill-rule="evenodd" d="M1,2 H3 V4 Z M115.8,69.6 A13.44 13.44 0 1 0 142.68,69.6 Z"/>';
    const commands = wordmarkCommands(source);
    expect(commands.slice(0, 4)).toEqual([['M', 1, 2], ['H', 3], ['V', 4], ['Z']]);
    expect(commands[4]).toEqual(['M', I_DOT.cx - I_DOT.r, I_DOT.cy]);
  });

  it('sets the dot of the i to a quarter of the o, centered on the golden section of the ascender space', () => {
    expect(2 * I_DOT.r).toBe((2 * O_RADIUS) / 4);
    expect((100 - I_DOT.cy) * PHI).toBeCloseTo(48, 9);
  });

  it('needs filled letters in its source', () => {
    expect(() => wordmarkCommands('<svg/>')).toThrow('The wordmark source has no filled letters');
  });
});
