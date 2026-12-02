import { assertSignature, readChunkAt } from './chunks.js';
import type { PngHeader } from './png-utils.types.js';

/**
 * The layout of the `IHDR` data: the offset of each field and the length.
 */
const IHDR = {
  width: 0,
  height: 4,
  bitDepth: 8,
  colorType: 9,
  interlace: 12,
  length: 13,
} as const;

/**
 * The position of the first chunk, after the signature.
 */
const FIRST_CHUNK = 8;

/**
 * The combinations of color type and bit depth that PNG allows, as
 * `<colorType>/<bitDepth>`.
 */
const VALID_DEPTHS = new Set([
  '0/1',
  '0/2',
  '0/4',
  '0/8',
  '0/16',
  '2/8',
  '2/16',
  '3/1',
  '3/2',
  '3/4',
  '3/8',
  '4/8',
  '4/16',
  '6/8',
  '6/16',
]);

/**
 * Reads the image header of a PNG file without reading the image data.
 *
 * Only the first chunk is read; it must be a valid `IHDR`.
 *
 * @param png - The PNG file.
 * @returns The header.
 * @throws {Error} If the file is not a PNG or its first chunk is not a valid `IHDR`.
 */
export function readHeader(png: Uint8Array): PngHeader {
  assertSignature(png);
  const { type, data } = readChunkAt(png, FIRST_CHUNK).chunk;
  if (type !== 'IHDR' || data.length !== IHDR.length) throw new Error('The PNG does not start with an IHDR chunk');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const header: PngHeader = {
    width: view.getUint32(IHDR.width),
    height: view.getUint32(IHDR.height),
    bitDepth: view.getUint8(IHDR.bitDepth),
    colorType: view.getUint8(IHDR.colorType),
    interlace: view.getUint8(IHDR.interlace),
  };
  if (header.width === 0 || header.height === 0) throw new Error('The PNG has no pixels');
  if (!VALID_DEPTHS.has(`${header.colorType}/${header.bitDepth}`)) {
    throw new Error(`Invalid bit depth ${header.bitDepth} for color type ${header.colorType}`);
  }
  if (header.interlace > 1) throw new Error(`Invalid interlace method ${header.interlace}`);
  return header;
}
