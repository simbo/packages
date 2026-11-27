import { crc32, deflateSync, inflateSync } from 'node:zlib';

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
 * A chunk of a PNG file.
 */
export interface PngChunk {
  type: string;
  data: Buffer;
}

/**
 * The header and the inflated image data of a PNG.
 */
export interface PngImage {
  width: number;
  height: number;
  depth: number;
  colorType: number;
  interlace: number;
  data: Buffer;
}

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
 * Reads the header and the inflated image data of a PNG.
 *
 * @param png - The PNG file.
 * @returns The image.
 */
export function readPng(png: Buffer): PngImage {
  const chunks = readChunks(png);
  const header = chunks.find(({ type }) => type === 'IHDR')?.data;
  if (header === undefined) throw new Error('The PNG has no header');
  return {
    width: header.readUInt32BE(0),
    height: header.readUInt32BE(4),
    depth: header.readUInt8(8),
    colorType: header.readUInt8(9),
    interlace: header.readUInt8(12),
    // eslint-disable-next-line n/no-sync -- The codec is pure computation on small files; async zlib would make every caller async.
    data: inflateSync(Buffer.concat(chunks.filter(({ type }) => type === 'IDAT').map(({ data }) => data))),
  };
}

/**
 * Predicts a byte from its neighbors with a PNG filter.
 *
 * @param filter - The filter type, 0 to 4.
 * @param a - The byte to the left.
 * @param b - The byte above.
 * @param c - The byte above left.
 * @returns The predicted byte.
 */
function predict(filter: number, a: number, b: number, c: number): number {
  switch (filter) {
    case 1: {
      return a;
    }
    case 2: {
      return b;
    }
    case 3: {
      return (a + b) >> 1;
    }
    case 4: {
      const p = a + b - c;
      const pa = Math.abs(p - a);
      const pb = Math.abs(p - b);
      const pc = Math.abs(p - c);
      if (pa <= pb && pa <= pc) return a;
      return pb <= pc ? b : c;
    }
    default: {
      return 0;
    }
  }
}

/**
 * Reverses the PNG filters of image data.
 *
 * @param data - The inflated image data, each row led by its filter type.
 * @param stride - The bytes per row.
 * @param bytesPerPixel - The bytes per pixel.
 * @returns The raw pixels.
 */
export function unfilter(data: Buffer, stride: number, bytesPerPixel: number): Buffer {
  const height = data.length / (stride + 1);
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = data.readUInt8(y * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bytesPerPixel ? pixels.readUInt8(y * stride + x - bytesPerPixel) : 0;
      const b = y > 0 ? pixels.readUInt8((y - 1) * stride + x) : 0;
      const c = x >= bytesPerPixel && y > 0 ? pixels.readUInt8((y - 1) * stride + x - bytesPerPixel) : 0;
      pixels.writeUInt8((data.readUInt8(y * (stride + 1) + 1 + x) + predict(filter, a, b, c)) & 255, y * stride + x);
    }
  }
  return pixels;
}

/**
 * Decodes an 8-bit true color PNG without interlacing into RGBA pixels.
 *
 * @param png - The PNG file.
 * @returns The width, the height, and the pixels, four bytes each.
 */
export function decodeRgba(png: Buffer): { width: number; height: number; pixels: Buffer } {
  const { width, height, depth, colorType, interlace, data } = readPng(png);
  if (depth !== 8 || interlace !== 0 || (colorType !== RGB && colorType !== RGBA)) {
    throw new Error('Expected an 8-bit true color PNG without interlacing');
  }
  const channels = colorType === RGBA ? 4 : 3;
  const raw = unfilter(data, width * channels, channels);
  if (channels === 4) return { width, height, pixels: raw };
  const pixels = Buffer.alloc(width * height * 4, 255);
  for (let pixel = 0; pixel < width * height; pixel++) raw.copy(pixels, pixel * 4, pixel * 3, pixel * 3 + 3);
  return { width, height, pixels };
}

/**
 * Encodes RGBA pixels as an 8-bit true color PNG without filters.
 *
 * @param width - The width in pixels.
 * @param height - The height in pixels.
 * @param rgba - The pixels, four bytes each.
 * @param colorType - {@link RGB} drops the alpha channel, {@link RGBA} keeps it.
 * @returns The PNG file.
 */
export function encodePng(
  width: number,
  height: number,
  rgba: Buffer,
  colorType: typeof RGB | typeof RGBA = RGB,
): Buffer {
  const channels = colorType === RGBA ? 4 : 3;
  // Each row starts with filter type 0, none.
  const rows = Buffer.alloc(height * (width * channels + 1));
  for (let pixel = 0; pixel < width * height; pixel++) {
    const y = Math.floor(pixel / width);
    rgba.copy(rows, y * (width * channels + 1) + 1 + (pixel % width) * channels, pixel * 4, pixel * 4 + channels);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.writeUInt8(8, 8);
  header.writeUInt8(colorType, 9);
  return writeChunks([
    { type: 'IHDR', data: header },
    // eslint-disable-next-line n/no-sync -- The codec is pure computation on small files; async zlib would make every caller async.
    { type: 'IDAT', data: deflateSync(rows, { level: 9 }) },
    { type: 'IEND', data: Buffer.alloc(0) },
  ]);
}

/**
 * Converts an 8-bit RGBA PNG without interlacing to an 8-bit RGB PNG.
 *
 * @param png - The RGBA PNG.
 * @returns The RGB PNG, without any other chunks.
 */
export function toRgb(png: Buffer): Buffer {
  const { colorType } = readPng(png);
  if (colorType !== RGBA) throw new Error('Expected an 8-bit RGBA PNG without interlacing');
  const { width, height, pixels } = decodeRgba(png);
  return encodePng(width, height, pixels);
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
