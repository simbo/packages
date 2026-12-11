import { describe, expect, it } from 'vitest';

import { truncateList } from './truncate-list.js';

describe('truncateList', () => {
  const items = ['a.ts', 'b.ts', 'c.ts', 'd.ts', 'e.ts'];

  it('shows the first items and counts the rest', () => {
    expect(truncateList(items, 2)).toBe('a.ts, b.ts, and 3 more');
  });

  it('shows all items up to the maximum', () => {
    expect(truncateList(items, 5)).toBe('a.ts, b.ts, c.ts, d.ts, e.ts');
    expect(truncateList(items, 10)).toBe('a.ts, b.ts, c.ts, d.ts, e.ts');
  });

  it('shows a single item', () => {
    expect(truncateList(['a.ts'], 1)).toBe('a.ts');
    expect(truncateList(items, 1)).toBe('a.ts, and 4 more');
  });

  it('returns an empty string without items', () => {
    expect(truncateList([], 3)).toBe('');
  });

  it.each([0, -1, 1.5, NaN, Infinity])('rejects the maximum %s', max => {
    expect(() => truncateList(items, max)).toThrow(RangeError);
  });
});
