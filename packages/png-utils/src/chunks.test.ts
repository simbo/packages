import { describe, expect, it } from 'vitest';

import { ascii, idat, ihdr, png, text } from '../tests/fixtures.js';

import { readChunks, writeChunks } from './chunks.js';

/**
 * A signature and an `IEND` chunk, written by hand so the tests do not depend on
 * `writeChunks()` alone.
 */
const HANDWRITTEN = Uint8Array.from([
  // Signature
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  // IEND with length 0 and its CRC
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

/**
 * The position of the data of the chunk after `IHDR` in the test files: the
 * signature, `IHDR`, and the length and type of the chunk.
 */
const SECOND_CHUNK_DATA = 8 + 25 + 8;

const iend = { type: 'IEND', data: new Uint8Array(0) };

describe('writeChunks()', () => {
  it('writes the signature, the length, the type, the data, and the CRC', () => {
    expect(writeChunks([iend])).toStrictEqual(HANDWRITTEN);
  });

  it('rejects an invalid chunk type', () => {
    expect(() => writeChunks([{ type: 'IEN', data: new Uint8Array(0) }])).toThrow('Invalid chunk type "IEN"');
    expect(() => writeChunks([{ type: 'IE1D', data: new Uint8Array(0) }])).toThrow('Invalid chunk type');
  });

  it('rejects data above the PNG limit', () => {
    const data = { length: 0x80_00_00_00 } as Uint8Array;
    expect(() => writeChunks([{ type: 'IDAT', data }])).toThrow('Chunk IDAT is too long');
  });
});

describe('readChunks()', () => {
  it('reads a handwritten file', () => {
    expect(readChunks(HANDWRITTEN)).toStrictEqual([iend]);
  });

  it('reads the chunks that writeChunks() writes, in their order', () => {
    const chunks = [ihdr(), text('Title', 'A'), idat(1, 2), idat(3), iend];
    expect(readChunks(writeChunks(chunks))).toStrictEqual(chunks);
  });

  it('returns views of the file', () => {
    const file = png([idat(7)]);
    const [, chunk] = readChunks(file);
    expect(chunk.data.buffer).toBe(file.buffer);
  });

  it('reads a file that is a view into a larger buffer', () => {
    const file = png([idat(1)]);
    const larger = new Uint8Array(file.length + 10);
    larger.set(file, 5);
    expect(readChunks(larger.subarray(5, 5 + file.length))).toStrictEqual(readChunks(file));
  });

  it('ignores bytes after IEND', () => {
    const file = png([idat(1)]);
    const appended = new Uint8Array([...file, ...ascii('the rest of a cropped image')]);
    expect(readChunks(appended)).toStrictEqual(readChunks(file));
  });

  it('rejects a file without the PNG signature', () => {
    expect(() => readChunks(ascii('GIF89a'))).toThrow('Not a PNG file');
    expect(() => readChunks(new Uint8Array(0))).toThrow('Not a PNG file');
  });

  it('rejects a file without IEND', () => {
    const file = png([idat(1)]).subarray(0, -12);
    expect(() => readChunks(file)).toThrow('The PNG has no IEND chunk');
  });

  it('rejects a truncated file', () => {
    const file = png([idat(1, 2, 3)]);
    expect(() => readChunks(file.subarray(0, SECOND_CHUNK_DATA - 2))).toThrow(/^The PNG is truncated$/v);
    expect(() => readChunks(file.subarray(0, SECOND_CHUNK_DATA + 4))).toThrow('The PNG is truncated in chunk IDAT');
  });

  it('rejects a chunk with a wrong CRC', () => {
    const file = png([idat(1, 2, 3)]);
    file[SECOND_CHUNK_DATA] = 9;
    expect(() => readChunks(file)).toThrow('The CRC of chunk IDAT does not match');
  });

  it('rejects an invalid chunk type', () => {
    const file = png([]);
    file[12] = 0x31;
    expect(() => readChunks(file)).toThrow('Invalid chunk type');
  });

  it('rejects a chunk length above the PNG limit', () => {
    const file = png([]);
    new DataView(file.buffer).setUint32(8, 0x80_00_00_00);
    expect(() => readChunks(file)).toThrow('Invalid chunk length 2147483648');
  });
});
