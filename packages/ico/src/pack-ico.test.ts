import { describe, expect, it } from 'vitest';

import { png } from '../tests/fixtures.js';

import { packIco } from './pack-ico.js';
import { readIco } from './read-ico.js';

/**
 * The little-endian bytes of an unsigned 32-bit integer.
 *
 * @param value - The integer.
 * @returns The four bytes.
 */
function uint32(value: number): number[] {
  return [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, value >>> 24];
}

describe('packIco()', () => {
  it('writes the header, the directory, and the images', () => {
    const small = png({ width: 32, height: 32 });
    const large = png({ width: 256, height: 256, colorType: 2 });
    const ico = packIco([small, large]);
    const directory = 6 + 2 * 16;
    // Reserved, type 1 (icon), 2 images
    const header = [0, 0, 1, 0, 2, 0];
    // 32 × 32, no palette, reserved, 1 plane, 32 bits, size, offset
    const first = [32, 32, 0, 0, 1, 0, 32, 0, ...uint32(small.length), ...uint32(directory)];
    // 256 × 256 written as 0, 24 bits for RGB
    const second = [0, 0, 0, 0, 1, 0, 24, 0, ...uint32(large.length), ...uint32(directory + small.length)];
    expect(ico.subarray(0, directory)).toStrictEqual(Uint8Array.from([...header, ...first, ...second]));
    expect(ico.subarray(directory)).toStrictEqual(new Uint8Array([...small, ...large]));
  });

  it('keeps the order of the images', () => {
    const ico = packIco([png({ width: 48, height: 48 }), png({ width: 16, height: 16 })]);
    expect(readIco(ico).map(({ width }) => width)).toStrictEqual([48, 16]);
  });

  it.each([
    [0, 1, 1],
    [0, 16, 16],
    [2, 8, 24],
    [2, 16, 48],
    [3, 4, 4],
    [3, 8, 8],
    [4, 8, 16],
    [6, 8, 32],
    [6, 16, 64],
  ])('derives the bits per pixel of color type %i with bit depth %i as %i', (colorType, bitDepth, bitsPerPixel) => {
    const ico = packIco([png({ width: 16, height: 16, colorType, bitDepth })]);
    expect(new DataView(ico.buffer).getUint16(6 + 6, true)).toBe(bitsPerPixel);
  });

  it('accepts images that are not square', () => {
    const [frame] = readIco(packIco([png({ width: 64, height: 32 })]));
    expect(frame).toMatchObject({ width: 64, height: 32 });
  });

  it('rejects no images', () => {
    expect(() => packIco([])).toThrow('An ICO file needs at least one image');
  });

  it('rejects images larger than 256 pixels', () => {
    expect(() => packIco([png({ width: 257, height: 16 })])).toThrow('Image 0 is 257 × 16 pixels, more than 256');
    expect(() => packIco([png({ width: 16, height: 512 })])).toThrow('Image 0 is 16 × 512 pixels, more than 256');
  });

  it('rejects two images of the same size', () => {
    const images = [png({ width: 32, height: 32 }), png({ width: 32, height: 32, colorType: 2 })];
    expect(() => packIco(images)).toThrow('Image 1 repeats the size 32 × 32');
  });

  it('rejects more images than the directory holds', () => {
    const images = Array.from({ length: 0x1_00_00 }, () => new Uint8Array(0));
    expect(() => packIco(images)).toThrow('An ICO file holds at most 65535 images');
  });

  it('rejects data that are not a PNG', () => {
    expect(() => packIco([new Uint8Array(40)])).toThrow('Not a PNG file');
  });
});
