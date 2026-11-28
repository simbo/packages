import { deflateSync } from 'node:zlib';

import {
  colorProfile,
  decodeRgba,
  encodePng,
  packIco,
  PNG_SIGNATURE,
  pngChunk,
  readChunks,
  readPng,
  RGB,
  RGBA,
  stripMetadata,
  toRgb,
  unfilter,
  writeChunks,
} from './png.ts';

/**
 * Builds a PNG one pixel high from filtered rows, each led by its filter type.
 *
 * @param width - The width in pixels.
 * @param colorType - The PNG color type.
 * @param rows - The filtered image data.
 * @param extra - Further chunks before the image data.
 * @returns The PNG file.
 */
function png(width: number, colorType: number, rows: number[], extra: Buffer[] = []): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(1, 4);
  header.writeUInt8(8, 8);
  header.writeUInt8(colorType, 9);
  // eslint-disable-next-line n/no-sync -- Builds a fixture for the synchronous codec under test.
  const image = deflateSync(Buffer.from(rows));
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', header),
    ...extra,
    pngChunk('IDAT', image),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('chunks', () => {
  it('reads and writes chunks without a change', () => {
    const file = png(1, RGB, [0, 1, 2, 3], [pngChunk('tEXt', Buffer.from('Software\0Pixelmator'))]);
    expect(readChunks(file).map(({ type }) => type)).toEqual(['IHDR', 'tEXt', 'IDAT', 'IEND']);
    expect(writeChunks(readChunks(file)).equals(file)).toBe(true);
  });

  it('rejects files that are not PNG', () => {
    expect(() => readChunks(Buffer.from('not a png'))).toThrow('Not a PNG file');
  });

  it('rejects truncated files', () => {
    const file = png(1, RGB, [0, 1, 2, 3]);
    expect(() => readChunks(file.subarray(0, -4))).toThrow('The PNG is truncated');
    expect(() => readChunks(file.subarray(0, 12))).toThrow('The PNG is truncated');
  });

  it('removes metadata and keeps the image data', () => {
    const file = png(
      1,
      RGB,
      [0, 1, 2, 3],
      [
        pngChunk('tEXt', Buffer.from('Software\0Pixelmator')),
        pngChunk('eXIf', Buffer.from('exif')),
        pngChunk('iCCP', Buffer.from('Display P3\0\0data')),
        pngChunk('pHYs', Buffer.alloc(9)),
      ],
    );
    const stripped = stripMetadata(file);
    expect(readChunks(stripped).map(({ type }) => type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect(decodeRgba(stripped).pixels.equals(decodeRgba(file).pixels)).toBe(true);
  });

  it('names the color profile', () => {
    const srgb = pngChunk('sRGB', Buffer.from([0]));
    const p3 = pngChunk('iCCP', Buffer.from('Display P3\0\0x'));
    expect(colorProfile(png(1, RGB, [0, 1, 2, 3]))).toBeUndefined();
    expect(colorProfile(png(1, RGB, [0, 1, 2, 3], [srgb]))).toBe('sRGB');
    expect(colorProfile(png(1, RGB, [0, 1, 2, 3], [p3]))).toBe('Display P3');
  });
});

describe('unfilter', () => {
  it('reverses the filters none, sub, up, average, and Paeth', () => {
    // One byte per pixel, two pixels per row; every row decodes to 10, 20.
    const data = Buffer.from([0, 10, 20, 1, 10, 10, 2, 0, 0, 3, 5, 5, 4, 0, 0]);
    expect([...unfilter(data, 2, 1)]).toEqual([10, 20, 10, 20, 10, 20, 10, 20, 10, 20]);
  });
});

describe('decodeRgba and encodePng', () => {
  it('decodes RGB with an opaque alpha channel', () => {
    expect([...decodeRgba(png(2, RGB, [0, 1, 2, 3, 4, 5, 6])).pixels]).toEqual([1, 2, 3, 255, 4, 5, 6, 255]);
  });

  it('accepts only 8-bit true color', () => {
    expect(() => decodeRgba(png(1, 3, [0, 0]))).toThrow('Expected an 8-bit true color PNG without interlacing');
  });

  it('round-trips pixels with and without alpha', () => {
    const pixels = Buffer.from([1, 2, 3, 128, 4, 5, 6, 255]);
    expect(decodeRgba(encodePng(2, 1, pixels, RGBA)).pixels.equals(pixels)).toBe(true);
    expect([...decodeRgba(encodePng(2, 1, pixels)).pixels]).toEqual([1, 2, 3, 255, 4, 5, 6, 255]);
  });
});

describe('toRgb', () => {
  it('drops the alpha channel and keeps the colors', () => {
    const rgb = readPng(toRgb(png(2, RGBA, [0, 1, 2, 3, 255, 4, 5, 6, 128])));
    expect(rgb).toMatchObject({ width: 2, height: 1, depth: 8, colorType: RGB, interlace: 0 });
    expect([...rgb.data]).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('accepts only RGBA', () => {
    expect(() => toRgb(png(1, RGB, [0, 1, 2, 3]))).toThrow('Expected an 8-bit RGBA PNG without interlacing');
  });
});

describe('packIco', () => {
  it('writes the directory of the frames and appends them', () => {
    const a = Buffer.from('first');
    const b = Buffer.from('second frame');
    const ico = packIco([
      [16, a],
      [32, b],
    ]);
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(2);
    expect(ico.readUInt8(6)).toBe(16);
    expect(ico.readUInt32LE(6 + 8)).toBe(a.length);
    expect(ico.readUInt32LE(6 + 12)).toBe(38);
    expect(ico.readUInt8(22)).toBe(32);
    expect(ico.readUInt32LE(22 + 12)).toBe(38 + a.length);
    expect(ico.subarray(38).toString()).toBe('firstsecond frame');
  });
});
