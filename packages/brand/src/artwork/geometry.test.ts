import { formatList, PHI, rad, round } from './geometry.ts';

describe('geometry', () => {
  it('has the golden ratio', () => {
    expect(PHI).toBeCloseTo(1.618034, 6);
    expect(PHI * PHI).toBeCloseTo(PHI + 1, 12);
  });

  it('converts degrees to radians', () => {
    expect(rad(180)).toBe(Math.PI);
    expect(rad(-90)).toBe(-Math.PI / 2);
  });

  it('rounds to two decimals without a negative zero', () => {
    expect(round(1.23456)).toBe(1.23);
    expect(round(-0.001)).toBe(0);
    expect(Object.is(round(-0.001), -0)).toBe(false);
  });

  it('formats a list of numbers', () => {
    expect(formatList([-98.634, 0, 197.267])).toBe('-98.63 0 197.27');
  });
});
