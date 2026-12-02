import { ICO } from './layout.js';
import { readPngSize } from './png-header.js';

/**
 * Packs PNG images into an ICO file with PNG frames.
 *
 * Reads width, height, and bits per pixel of each frame from its PNG header.
 * The frames keep their order; the images are stored unchanged. The directory
 * entries have one color plane and no palette color count.
 *
 * @param pngs - The PNG files, at most 256 × 256 pixels each, every size once.
 * @returns The ICO file.
 * @throws {Error} If there is no image, an image is not a PNG or is larger than 256 pixels, or two images have the same size.
 */
export function packIco(pngs: readonly Uint8Array[]): Uint8Array {
  if (pngs.length === 0) throw new Error('An ICO file needs at least one image');
  if (pngs.length > ICO.maxFrames) throw new Error(`An ICO file holds at most ${ICO.maxFrames} images`);
  const sizes = new Set<string>();
  const frames = pngs.map((png, index) => {
    const { width, height, bitsPerPixel } = readPngSize(png);
    if (width > ICO.maxSize || height > ICO.maxSize) {
      throw new Error(`Image ${index} is ${width} × ${height} pixels, more than ${ICO.maxSize}`);
    }
    const size = `${width} × ${height}`;
    if (sizes.has(size)) throw new Error(`Image ${index} repeats the size ${size}`);
    sizes.add(size);
    return { width, height, bitsPerPixel, png };
  });

  const directorySize = ICO.headerSize + ICO.entrySize * frames.length;
  const ico = new Uint8Array(directorySize + frames.reduce((sum, { png }) => sum + png.length, 0));
  const view = new DataView(ico.buffer);
  view.setUint16(ICO.header.type, ICO.iconType, true);
  view.setUint16(ICO.header.count, frames.length, true);
  let offset = directorySize;
  for (const [index, { width, height, bitsPerPixel, png }] of frames.entries()) {
    const entry = ICO.headerSize + ICO.entrySize * index;
    // A byte cannot hold 256, so the format writes it as 0.
    view.setUint8(entry + ICO.entry.width, width % ICO.maxSize);
    view.setUint8(entry + ICO.entry.height, height % ICO.maxSize);
    view.setUint16(entry + ICO.entry.planes, 1, true);
    view.setUint16(entry + ICO.entry.bitsPerPixel, bitsPerPixel, true);
    view.setUint32(entry + ICO.entry.size, png.length, true);
    view.setUint32(entry + ICO.entry.offset, offset, true);
    ico.set(png, offset);
    offset += png.length;
  }
  return ico;
}
