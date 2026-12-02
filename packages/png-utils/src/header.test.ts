import { describe, expect, it } from 'vitest';

import { idat, png } from '../tests/fixtures.js';

import { writeChunks } from './chunks.js';
import { readHeader } from './header.js';

describe('readHeader()', () => {
  it('reads the fields of IHDR', () => {
    const file = png([idat(1)], { width: 300, height: 70_000, interlace: 1 });
    expect(readHeader(file)).toStrictEqual({ width: 300, height: 70_000, bitDepth: 8, colorType: 6, interlace: 1 });
  });

  it.each([
    [0, 1],
    [0, 2],
    [0, 4],
    [0, 8],
    [0, 16],
    [2, 8],
    [2, 16],
    [3, 1],
    [3, 2],
    [3, 4],
    [3, 8],
    [4, 8],
    [4, 16],
    [6, 8],
    [6, 16],
  ])('accepts color type %i with bit depth %i', (colorType, bitDepth) => {
    const file = png([], { colorType, bitDepth });
    expect(readHeader(file)).toMatchObject({ colorType, bitDepth });
  });

  it('reads only the first chunk', () => {
    const file = png([idat(1)]);
    // A wrong CRC in IDAT does not matter.
    file[8 + 25 + 9] ^= 0xff;
    expect(readHeader(file).width).toBe(2);
  });

  it('rejects a file that does not start with IHDR', () => {
    const file = writeChunks([idat(1), { type: 'IEND', data: new Uint8Array(0) }]);
    expect(() => readHeader(file)).toThrow('The PNG does not start with an IHDR chunk');
  });

  it('rejects an IHDR with a wrong length', () => {
    const file = writeChunks([{ type: 'IHDR', data: new Uint8Array(12) }]);
    expect(() => readHeader(file)).toThrow('The PNG does not start with an IHDR chunk');
  });

  it('rejects an IHDR with a wrong CRC', () => {
    const file = png([]);
    file[8 + 21] ^= 0xff;
    expect(() => readHeader(file)).toThrow('The CRC of chunk IHDR does not match');
  });

  it('rejects an image without pixels', () => {
    expect(() => readHeader(png([], { width: 0 }))).toThrow('The PNG has no pixels');
    expect(() => readHeader(png([], { height: 0 }))).toThrow('The PNG has no pixels');
  });

  it('rejects invalid color types, bit depths, and interlace methods', () => {
    expect(() => readHeader(png([], { colorType: 5 }))).toThrow('Invalid bit depth 8 for color type 5');
    expect(() => readHeader(png([], { colorType: 2, bitDepth: 4 }))).toThrow('Invalid bit depth 4 for color type 2');
    expect(() => readHeader(png([], { interlace: 2 }))).toThrow('Invalid interlace method 2');
  });

  it('rejects a file that is not a PNG', () => {
    expect(() => readHeader(new Uint8Array(8))).toThrow('Not a PNG file');
  });
});
