import { describe, expect, it } from 'vitest';

import { ascii, idat, png, text, types } from '../tests/fixtures.js';

import { readChunks } from './chunks.js';
import { stripMetadata } from './strip-metadata.js';

describe('stripMetadata()', () => {
  const plte = { type: 'PLTE', data: Uint8Array.from([0, 0, 0, 255, 255, 255]) };
  const trns = { type: 'tRNS', data: Uint8Array.from([0]) };
  const srgb = { type: 'sRGB', data: Uint8Array.from([0]) };
  const time = { type: 'tIME', data: new Uint8Array(7) };

  it('keeps the image chunks byte for byte and removes all others', () => {
    const indexed = { colorType: 3 };
    const clean = png([plte, trns, idat(1, 2), idat(3)], indexed);
    const chunks = [text('Author', 'Someone'), srgb, plte, trns, time, idat(1, 2), text('Comment', 'x'), idat(3)];
    expect(stripMetadata(png(chunks, indexed))).toStrictEqual(clean);
  });

  it('returns an unchanged copy of a file without metadata', () => {
    const file = png([idat(1)]);
    const stripped = stripMetadata(file);
    expect(stripped).toStrictEqual(file);
    expect(stripped.buffer).not.toBe(file.buffer);
  });

  it('keeps the chunk types in keep', () => {
    const stripped = stripMetadata(png([srgb, text('Title', 'A'), idat(1)]), { keep: ['sRGB'] });
    expect(types(readChunks(stripped))).toStrictEqual(['IHDR', 'sRGB', 'IDAT', 'IEND']);
  });

  it('removes bytes after IEND', () => {
    const file = png([idat(1)]);
    const appended = new Uint8Array([...file, ...ascii('hidden')]);
    expect(stripMetadata(appended)).toStrictEqual(file);
  });

  it('rejects a corrupt file', () => {
    const file = png([idat(1)]);
    file[8 + 25 + 8] ^= 0xff;
    expect(() => stripMetadata(file)).toThrow('The CRC of chunk IDAT does not match');
  });
});
