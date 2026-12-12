import { describe, expect, it } from 'vitest';

import { formatSize } from './format-size.js';

const KIB = 1024;
const MIB = KIB * KIB;
const GIB = MIB * KIB;
const TIB = GIB * KIB;

describe('formatSize', () => {
  it.each([
    [0, '0 B'],
    [1, '1 B'],
    [512, '512 B'],
    [1023, '1023 B'],
  ])('shows %s bytes as they are', (bytes, expected) => {
    expect(formatSize(bytes)).toBe(expected);
  });

  it.each([
    [KIB, '1.0 KiB'],
    [3584, '3.5 KiB'],
    [1_258_291, '1.2 MiB'],
    [5 * GIB, '5.0 GiB'],
    [2.5 * TIB, '2.5 TiB'],
  ])('shows %s bytes in the largest unit below 1024', (bytes, expected) => {
    expect(formatSize(bytes)).toBe(expected);
  });

  it.each([
    [MIB - 1, '1.0 MiB'],
    [GIB - 1, '1.0 GiB'],
    [Math.round(1023.94 * KIB), '1023.9 KiB'],
  ])('moves %s bytes to the next unit only if rounding reaches 1024', (bytes, expected) => {
    expect(formatSize(bytes)).toBe(expected);
  });

  it('shows sizes from 1024 TiB in TiB', () => {
    expect(formatSize(2048 * TIB)).toBe('2048.0 TiB');
  });

  it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects %s bytes', bytes => {
    expect(() => formatSize(bytes)).toThrow(RangeError);
  });
});
