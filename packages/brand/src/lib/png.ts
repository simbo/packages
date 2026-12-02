import { crc32 } from 'node:zlib';

import type { PngChunk, PngHeader } from './png.types.ts';

/**
 * The signature at the start of every PNG file.
 */
export const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * The PNG color types of 8-bit true color.
 */
export const RGB = 2 as const;
export const RGBA = 6 as const;

/**
 * Chunks that carry the image itself; every other chunk is metadata.
 */
const IMAGE_CHUNKS = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']);

/**
 * Builds a PNG chunk with its length and checksum.
 *
 * @param type - The four-letter chunk type.
 * @param data - The chunk data.
 * @returns The chunk.
 */
export function pngChunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 'ascii');
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, 8 + data.length)), 8 + data.length);
  return chunk;
}

/**
 * Reads the chunks of a PNG file.
 *
 * @param png - The PNG file.
 * @returns The chunks in their order.
 */
export function readChunks(png: Buffer): PngChunk[] {
  if (!png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error('Not a PNG file');
  const chunks: PngChunk[] = [];
  let position = 8;
  while (position < png.length) {
    if (position + 12 > png.length) throw new Error('The PNG is truncated');
    const length = png.readUInt32BE(position);
    if (position + 12 + length > png.length) throw new Error('The PNG is truncated');
    chunks.push({
      type: png.toString('ascii', position + 4, position + 8),
      data: png.subarray(position + 8, position + 8 + length),
    });
    position += 12 + length;
  }
  return chunks;
}

/**
 * Writes chunks as a PNG file.
 *
 * @param chunks - The chunks in their order.
 * @returns The PNG file.
 */
export function writeChunks(chunks: readonly PngChunk[]): Buffer {
  return Buffer.concat([PNG_SIGNATURE, ...chunks.map(({ type, data }) => pngChunk(type, data))]);
}

/**
 * Returns the name of the embedded color profile, if there is one.
 *
 * @param png - The PNG file.
 * @returns The profile name, `sRGB` for an sRGB chunk, or `undefined`.
 */
export function colorProfile(png: Buffer): string | undefined {
  for (const { type, data } of readChunks(png)) {
    if (type === 'sRGB') return 'sRGB';
    if (type === 'iCCP') return data.toString('latin1', 0, data.indexOf(0));
  }
  return undefined;
}

/**
 * Removes all metadata from a PNG: text, time, color profiles, and every other
 * chunk that does not carry the image. The image data stays byte for byte.
 *
 * @param png - The PNG file.
 * @returns The PNG file without metadata.
 */
export function stripMetadata(png: Buffer): Buffer {
  return writeChunks(readChunks(png).filter(({ type }) => IMAGE_CHUNKS.has(type)));
}

/**
 * Reads the header of a PNG without decoding the image.
 *
 * @param png - The PNG file.
 * @returns The header.
 */
export function readHeader(png: Buffer): PngHeader {
  const header = readChunks(png).find(({ type }) => type === 'IHDR')?.data;
  if (header === undefined) throw new Error('The PNG has no header');
  return {
    width: header.readUInt32BE(0),
    height: header.readUInt32BE(4),
    depth: header.readUInt8(8),
    colorType: header.readUInt8(9),
    interlace: header.readUInt8(12),
  };
}

/**
 * Packs PNG bitmaps into an ICO file with PNG frames.
 *
 * @param frames - The bitmaps with their size in pixels, at most 255.
 * @returns The ICO file.
 */
export function packIco(frames: readonly (readonly [number, Buffer])[]): Buffer {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(frames.length, 4);
  let offset = head.length + 16 * frames.length;
  const entries = frames.map(([size, png]) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size, 0);
    entry.writeUInt8(size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([head, ...entries, ...frames.map(([, png]) => png)]);
}
