import { formatPath, parsePath, transformPath } from './path.ts';

describe('parsePath', () => {
  it('parses absolute commands and continues numbers after M as L', () => {
    expect(parsePath('M1,2 3,4 H5 V6 Z')).toEqual([['M', 1, 2], ['L', 3, 4], ['H', 5], ['V', 6], ['Z']]);
  });

  it('parses arcs, curves, and exponents', () => {
    expect(parsePath('M0 0 A10 10 0 1 0 1e-3,-2 C1 2 3 4 5 6')).toEqual([
      ['M', 0, 0],
      ['A', 10, 10, 0, 1, 0, 0.001, -2],
      ['C', 1, 2, 3, 4, 5, 6],
    ]);
  });

  it('rejects relative and unknown commands', () => {
    expect(() => parsePath('m1,2')).toThrow('Unsupported path command "m"');
    expect(() => parsePath('Q1,2 3,4')).toThrow('Unsupported path command "Q"');
  });
});

describe('transformPath', () => {
  it('scales and moves every coordinate, but not arc flags and rotation', () => {
    expect(
      transformPath(
        [['M', 1, 2], ['L', 3, 4], ['H', 5], ['V', 6], ['A', 10, 20, 30, 1, 0, 7, 8], ['C', 1, 1, 2, 2, 3, 3], ['Z']],
        2,
        10,
        100,
      ),
    ).toEqual([
      ['M', 12, 104],
      ['L', 16, 108],
      ['H', 20],
      ['V', 112],
      ['A', 20, 40, 30, 1, 0, 24, 116],
      ['C', 12, 102, 14, 104, 16, 106],
      ['Z'],
    ]);
  });
});

describe('formatPath', () => {
  it('rounds coordinates and keeps arc flags', () => {
    expect(formatPath([['M', 1.234, -0.001], ['A', 80, 80, 0, 0, 1, 2.345, 3.456], ['H', 1.005], ['Z']])).toBe(
      'M1.23,0 A80 80 0 0 1 2.35,3.46 H1 Z',
    );
  });

  it('round-trips a parsed path', () => {
    const path = 'M119.24,200 V100 H139.24 V200 Z M1,2 A3 4 0 1 0 5,6 Z';
    expect(formatPath(parsePath(path))).toBe(path);
  });
});
