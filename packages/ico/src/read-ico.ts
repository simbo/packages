import type { IcoFrame } from './ico.types.js';
import { ICO } from './layout.js';
import { isPng, readPngSize } from './png-header.js';

/**
 * The layout of the `BITMAPINFOHEADER` at the start of a BMP frame. All
 * numbers are little-endian.
 */
const BMP = {
  headerSize: 0,
  width: 4,
  height: 8,
  bitCount: 14,
  minHeaderSize: 40,
} as const;

/**
 * Reads a BMP frame from its `BITMAPINFOHEADER`.
 *
 * @param data - The frame data.
 * @param index - The index of the frame, for errors.
 * @returns The frame.
 * @throws {Error} If the data do not start with a `BITMAPINFOHEADER`.
 */
function readBmpFrame(data: Uint8Array, index: number): IcoFrame {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.length < BMP.minHeaderSize || view.getUint32(BMP.headerSize, true) < BMP.minHeaderSize) {
    throw new Error(`Frame ${index} is neither a PNG nor a BMP`);
  }
  return {
    width: Math.abs(view.getInt32(BMP.width, true)),
    // The height counts the color image and the transparency mask.
    height: Math.abs(view.getInt32(BMP.height, true)) / 2,
    bitsPerPixel: view.getUint16(BMP.bitCount, true),
    format: 'bmp',
    data,
  };
}

/**
 * Reads the frames of an ICO file.
 *
 * Width, height, and bits per pixel come from each image itself, not from the
 * directory, which may be wrong. The frame data are views of the file, not
 * copies.
 *
 * @param ico - The ICO file.
 * @returns The frames in the order of the directory.
 * @throws {Error} If the file is not an ICO, is a cursor, is truncated, has no frames, or has a frame that is neither PNG nor BMP.
 */
export function readIco(ico: Uint8Array): IcoFrame[] {
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);
  if (ico.length < ICO.headerSize || view.getUint16(ICO.header.reserved, true) !== 0) {
    throw new Error('Not an ICO file');
  }
  const type = view.getUint16(ICO.header.type, true);
  if (type === ICO.cursorType) throw new Error('Cursors are not supported');
  if (type !== ICO.iconType) throw new Error('Not an ICO file');
  const count = view.getUint16(ICO.header.count, true);
  if (count === 0) throw new Error('The ICO has no frames');
  if (ico.length < ICO.headerSize + ICO.entrySize * count) throw new Error('The ICO is truncated in its directory');

  return Array.from({ length: count }, (_, index) => {
    const entry = ICO.headerSize + ICO.entrySize * index;
    const size = view.getUint32(entry + ICO.entry.size, true);
    const offset = view.getUint32(entry + ICO.entry.offset, true);
    if (offset + size > ico.length) throw new Error(`The ICO is truncated in frame ${index}`);
    const data = ico.subarray(offset, offset + size);
    return isPng(data) ? { ...readPngSize(data), format: 'png', data } : readBmpFrame(data, index);
  });
}
