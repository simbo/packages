import { describe, expect, it } from 'vitest';

import { png } from '../tests/fixtures.js';

import { PNG_COLOR_TYPE } from './color-type.js';
import { readHeader } from './header.js';

describe('PNG_COLOR_TYPE', () => {
  it.each(Object.entries(PNG_COLOR_TYPE))('names color type %s, which readHeader() reads', (_name, colorType) => {
    expect(readHeader(png([], { colorType, bitDepth: 8 })).colorType).toBe(colorType);
  });

  it('cannot be changed', () => {
    expect(Object.isFrozen(PNG_COLOR_TYPE)).toBe(true);
  });
});
