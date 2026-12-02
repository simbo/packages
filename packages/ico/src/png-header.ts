import type { PngSize } from './png-header.types.js';

/**
 * The signature at the start of every PNG file.
 */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- The bytes are the signature.
const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

/**
 * The layout of the start of a PNG file: the signature, then the length and the
 * type of the first chunk, then the `IHDR` fields.
 */
const LAYOUT = {
  length: 8,
  type: 12,
  width: 16,
  height: 20,
  bitDepth: 24,
  colorType: 25,
  end: 29,
  ihdrLength: 13,
} as const;

/**
 * The channels of each PNG color type; indexed color has one, the palette
 * index.
 */
const CHANNELS: Partial<Record<number, number>> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/**
 * Whether bytes start with the PNG signature.
 *
 * @param data - The bytes.
 * @returns Whether the bytes start like a PNG file.
 */
export function isPng(data: Uint8Array): boolean {
  return data.length >= SIGNATURE.length && SIGNATURE.every((byte, index) => data[index] === byte);
}

/**
 * Reads the size and the bits per pixel from the `IHDR` chunk of a PNG file.
 * The CRC is not checked.
 *
 * @param png - The PNG file.
 * @returns The size and the bits per pixel.
 * @throws {Error} If the data are not a PNG file or do not start with a valid `IHDR`.
 */
export function readPngSize(png: Uint8Array): PngSize {
  if (!isPng(png)) throw new Error('Not a PNG file');
  if (png.length < LAYOUT.end) throw new Error('The PNG is truncated');
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const type = String.fromCodePoint(...png.subarray(LAYOUT.type, LAYOUT.width));
  if (type !== 'IHDR' || view.getUint32(LAYOUT.length) !== LAYOUT.ihdrLength) {
    throw new Error('The PNG does not start with an IHDR chunk');
  }
  const width = view.getUint32(LAYOUT.width);
  const height = view.getUint32(LAYOUT.height);
  const bitDepth = view.getUint8(LAYOUT.bitDepth);
  const colorType = view.getUint8(LAYOUT.colorType);
  const channels = CHANNELS[colorType];
  if (channels === undefined) throw new Error(`Invalid PNG color type ${colorType}`);
  if (width === 0 || height === 0) throw new Error('The PNG has no pixels');
  return { width, height, bitsPerPixel: channels * bitDepth };
}
