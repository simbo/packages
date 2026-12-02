import { writeChunks } from '../src/chunks.js';
import type { PngChunk, PngHeader } from '../src/png-utils.types.js';

/**
 * The bytes of an ASCII string.
 *
 * @param value - The string.
 * @returns The bytes.
 */
export function ascii(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

/**
 * Builds an `IHDR` chunk.
 *
 * @param header - The header fields; the defaults describe a 2×1 8-bit RGBA image.
 * @returns The chunk.
 */
export function ihdr(header: Partial<PngHeader> = {}): PngChunk {
  const { width = 2, height = 1, bitDepth = 8, colorType = 6, interlace = 0 } = header;
  const data = new Uint8Array(13);
  const view = new DataView(data.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  data.set([bitDepth, colorType, 0, 0, interlace], 8);
  return { type: 'IHDR', data };
}

/**
 * Builds a PNG file from chunks between `IHDR` and `IEND`. The image data are
 * not compressed pixels; the utilities never read them.
 *
 * @param chunks - The chunks after `IHDR`.
 * @param header - The header fields.
 * @returns The PNG file.
 */
export function png(chunks: readonly PngChunk[], header: Partial<PngHeader> = {}): Uint8Array {
  return writeChunks([ihdr(header), ...chunks, { type: 'IEND', data: new Uint8Array(0) }]);
}

/**
 * Builds an `IDAT` chunk with arbitrary bytes.
 *
 * @param bytes - The bytes.
 * @returns The chunk.
 */
export function idat(...bytes: number[]): PngChunk {
  return { type: 'IDAT', data: Uint8Array.from(bytes) };
}

/**
 * Builds a `tEXt` chunk.
 *
 * @param keyword - The keyword.
 * @param content - The text.
 * @returns The chunk.
 */
export function text(keyword: string, content: string): PngChunk {
  return { type: 'tEXt', data: ascii(`${keyword}\0${content}`) };
}

/**
 * Builds an `iCCP` chunk with a placeholder for the compressed profile.
 *
 * @param name - The profile name.
 * @returns The chunk.
 */
export function iccp(name: string): PngChunk {
  return { type: 'iCCP', data: new Uint8Array([...ascii(name), 0, 0, 0x78, 0x9c]) };
}

/**
 * The types of the chunks of a PNG file.
 *
 * @param chunks - The chunks.
 * @returns The types in their order.
 */
export function types(chunks: readonly PngChunk[]): string[] {
  return chunks.map(({ type }) => type);
}
