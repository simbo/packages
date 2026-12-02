import { readChunks, writeChunks } from './chunks.js';
import type { StripMetadataOptions } from './png-utils.types.js';

/**
 * The chunks that carry the image itself; every other chunk is metadata.
 */
const IMAGE_CHUNKS = ['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'] as const;

/**
 * Removes all metadata from a PNG file: text, time, EXIF, color information,
 * and every other chunk that does not carry the image. Bytes after `IEND` are
 * removed as well.
 *
 * The chunks `IHDR`, `PLTE`, `tRNS`, `IDAT`, and `IEND` stay in their order,
 * byte for byte. Without color chunks, viewers show the image as sRGB, so keep
 * them with `keep` if the image uses another color space.
 *
 * @param png - The PNG file.
 * @param options - The options.
 * @returns The PNG file without metadata.
 * @throws {Error} If the file is not a valid PNG, as {@link readChunks} checks.
 */
export function stripMetadata(png: Uint8Array, options: StripMetadataOptions = {}): Uint8Array {
  const keep = new Set<string>([...IMAGE_CHUNKS, ...(options.keep ?? [])]);
  return writeChunks(readChunks(png).filter(({ type }) => keep.has(type)));
}
