import { crc32 } from './crc32.js';
import type { PngChunk } from './png-utils.types.js';

/**
 * The signature at the start of every PNG file.
 */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- The bytes are the signature.
const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

/**
 * The layout of a chunk: the length, the type, the data, and the CRC.
 */
const CHUNK = {
  /**
   * The offset of the type.
   */
  type: 4,

  /**
   * The offset of the data.
   */
  data: 8,

  /**
   * The bytes of the CRC.
   */
  crc: 4,

  /**
   * The bytes of a chunk without its data.
   */
  overhead: 12,

  /**
   * The largest data length that PNG allows.
   */
  maxLength: 0x7f_ff_ff_ff,
} as const;

/**
 * Whether a chunk type has four ASCII letters.
 *
 * @param type - The chunk type.
 * @returns Whether the type is valid.
 */
function isChunkType(type: string): boolean {
  return /^[A-Za-z]{4}$/v.test(type);
}

/**
 * Throws unless the bytes start with the PNG signature.
 *
 * @param png - The PNG file.
 * @throws {Error} If the bytes do not start with the PNG signature.
 */
export function assertSignature(png: Uint8Array): void {
  if (png.length < SIGNATURE.length || SIGNATURE.some((byte, index) => png[index] !== byte)) {
    throw new Error('Not a PNG file');
  }
}

/**
 * Reads the chunk at a position and checks its length, type, and CRC.
 *
 * @param png - The PNG file.
 * @param position - The position of the chunk.
 * @returns The chunk and the position of the next one.
 * @throws {Error} If the chunk is truncated, too long, has an invalid type, or a wrong CRC.
 */
export function readChunkAt(png: Uint8Array, position: number): { chunk: PngChunk; next: number } {
  if (position + CHUNK.overhead > png.length) throw new Error('The PNG is truncated');
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const length = view.getUint32(position);
  if (length > CHUNK.maxLength) throw new Error(`Invalid chunk length ${length}`);
  const type = String.fromCodePoint(...png.subarray(position + CHUNK.type, position + CHUNK.data));
  if (!isChunkType(type)) throw new Error('Invalid chunk type');
  const end = position + CHUNK.data + length;
  if (end + CHUNK.crc > png.length) throw new Error(`The PNG is truncated in chunk ${type}`);
  if (crc32(png.subarray(position + CHUNK.type, end)) !== view.getUint32(end)) {
    throw new Error(`The CRC of chunk ${type} does not match`);
  }
  return { chunk: { type, data: png.subarray(position + CHUNK.data, end) }, next: end + CHUNK.crc };
}

/**
 * Reads the chunks of a PNG file up to and including `IEND`.
 *
 * Checks the signature and the length, type, and CRC of every chunk. Bytes
 * after `IEND` are not part of the image and are ignored. The chunk data are
 * views of the file, not copies.
 *
 * @param png - The PNG file.
 * @returns The chunks in their order.
 * @throws {Error} If the file is not a PNG, is truncated, has no `IEND`, or has an invalid chunk.
 */
export function readChunks(png: Uint8Array): PngChunk[] {
  assertSignature(png);
  const chunks: PngChunk[] = [];
  let position: number = SIGNATURE.length;
  while (position < png.length) {
    const { chunk, next } = readChunkAt(png, position);
    chunks.push(chunk);
    if (chunk.type === 'IEND') return chunks;
    position = next;
  }
  throw new Error('The PNG has no IEND chunk');
}

/**
 * Writes chunks as a PNG file, with the signature and the length and CRC of
 * every chunk.
 *
 * @param chunks - The chunks in their order.
 * @returns The PNG file.
 * @throws {Error} If a chunk type does not have four ASCII letters or a chunk is too long.
 */
export function writeChunks(chunks: readonly PngChunk[]): Uint8Array {
  let size: number = SIGNATURE.length;
  for (const { type, data } of chunks) {
    if (!isChunkType(type)) throw new Error(`Invalid chunk type "${type}"`);
    if (data.length > CHUNK.maxLength) throw new Error(`Chunk ${type} is too long`);
    size += CHUNK.overhead + data.length;
  }
  const png = new Uint8Array(size);
  const view = new DataView(png.buffer);
  const encoder = new TextEncoder();
  png.set(SIGNATURE);
  let position: number = SIGNATURE.length;
  for (const { type, data } of chunks) {
    view.setUint32(position, data.length);
    png.set(encoder.encode(type), position + CHUNK.type);
    png.set(data, position + CHUNK.data);
    const end = position + CHUNK.data + data.length;
    view.setUint32(end, crc32(png.subarray(position + CHUNK.type, end)));
    position = end + CHUNK.crc;
  }
  return png;
}
