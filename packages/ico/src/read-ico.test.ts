import { describe, expect, it } from 'vitest';

import { bmp, ico, png } from '../tests/fixtures.js';

import { packIco } from './pack-ico.js';
import { readIco } from './read-ico.js';

describe('readIco()', () => {
  it('reads PNG and BMP frames', () => {
    const pngFrame = png({ width: 256, height: 256 });
    const bmpFrame = bmp(16, 16, 8);
    expect(readIco(ico([pngFrame, bmpFrame]))).toStrictEqual([
      { width: 256, height: 256, bitsPerPixel: 32, format: 'png', data: pngFrame },
      { width: 16, height: 16, bitsPerPixel: 8, format: 'bmp', data: bmpFrame },
    ]);
  });

  it('reads what packIco() writes', () => {
    const images = [png({ width: 16, height: 16 }), png({ width: 32, height: 32, colorType: 3, bitDepth: 4 })];
    const frames = readIco(packIco(images));
    expect(frames.map(({ data }) => data)).toStrictEqual(images);
    expect(frames.map(({ bitsPerPixel }) => bitsPerPixel)).toStrictEqual([32, 4]);
  });

  it('packs the frames it reads into the same file', () => {
    const file = packIco([png({ width: 32, height: 32 }), png({ width: 48, height: 48 })]);
    const frames = readIco(file).map(({ data }) => data);
    expect(packIco(frames)).toStrictEqual(file);
  });

  it('returns views of the file', () => {
    const file = ico([png({ width: 16, height: 16 })]);
    const [frame] = readIco(file);
    expect(frame.data.buffer).toBe(file.buffer);
  });

  it('reads a file that is a view into a larger buffer', () => {
    const file = ico([png({ width: 16, height: 16 }), bmp(8, 8, 32)]);
    const larger = new Uint8Array(file.length + 10);
    larger.set(file, 5);
    expect(readIco(larger.subarray(5, 5 + file.length))).toStrictEqual(readIco(file));
  });

  it('reads the size of a BMP frame with a negative height', () => {
    const frame = bmp(16, 16, 24);
    new DataView(frame.buffer).setInt32(8, -32, true);
    expect(readIco(ico([frame]))).toMatchObject([{ width: 16, height: 16, bitsPerPixel: 24 }]);
  });

  it('rejects a file that is not an ICO', () => {
    expect(() => readIco(new Uint8Array(4))).toThrow('Not an ICO file');
    expect(() => readIco(Uint8Array.from([1, 0, 1, 0, 1, 0]))).toThrow('Not an ICO file');
    expect(() => readIco(ico([png({ width: 16, height: 16 })], 3))).toThrow('Not an ICO file');
  });

  it('rejects cursors', () => {
    expect(() => readIco(ico([png({ width: 16, height: 16 })], 2))).toThrow('Cursors are not supported');
  });

  it('rejects a file without frames', () => {
    expect(() => readIco(ico([]))).toThrow('The ICO has no frames');
  });

  it('rejects a truncated directory', () => {
    const file = ico([png({ width: 16, height: 16 })]);
    expect(() => readIco(file.subarray(0, 20))).toThrow('The ICO is truncated in its directory');
  });

  it('rejects a truncated frame', () => {
    const file = ico([png({ width: 16, height: 16 })]);
    expect(() => readIco(file.subarray(0, -1))).toThrow('The ICO is truncated in frame 0');
  });

  it('rejects a frame that is neither PNG nor BMP', () => {
    expect(() => readIco(ico([new Uint8Array(40)]))).toThrow('Frame 0 is neither a PNG nor a BMP');
    expect(() => readIco(ico([new Uint8Array(8)]))).toThrow('Frame 0 is neither a PNG nor a BMP');
  });

  it('rejects a PNG frame without a valid header', () => {
    const frame = png({ width: 16, height: 16 });
    expect(() => readIco(ico([frame.subarray(0, 20)]))).toThrow('The PNG is truncated');
    frame[12] = 0x58;
    expect(() => readIco(ico([frame]))).toThrow('The PNG does not start with an IHDR chunk');
    expect(() => readIco(ico([png({ width: 16, height: 16, colorType: 5 })]))).toThrow('Invalid PNG color type 5');
    expect(() => readIco(ico([png({ width: 0, height: 16 })]))).toThrow('The PNG has no pixels');
  });
});
