/**
 * The fields of a test PNG header.
 */
interface PngFields {
  width: number;
  height: number;
  bitDepth?: number;
  colorType?: number;
}

/**
 * Builds the start of a PNG file: the signature, an `IHDR` chunk with a zero
 * CRC, and some image bytes. The ICO functions read only the header.
 *
 * @param fields - The header fields; 8-bit RGBA by default.
 * @returns The PNG bytes.
 */
export function png(fields: PngFields): Uint8Array {
  const { width, height, bitDepth = 8, colorType = 6 } = fields;
  const data = new Uint8Array(8 + 25 + 3);
  const view = new DataView(data.buffer);
  data.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  view.setUint32(8, 13);
  data.set(new TextEncoder().encode('IHDR'), 12);
  view.setUint32(16, width);
  view.setUint32(20, height);
  data.set([bitDepth, colorType], 24);
  data.set([width % 251, height % 251, colorType], 33);
  return data;
}

/**
 * Builds a BMP frame: a `BITMAPINFOHEADER` with the doubled height that ICO
 * frames have, and some pixel bytes.
 *
 * @param width - The width in pixels.
 * @param height - The height in pixels, without the mask.
 * @param bitCount - The bits per pixel.
 * @returns The BMP bytes.
 */
export function bmp(width: number, height: number, bitCount: number): Uint8Array {
  const data = new Uint8Array(44);
  const view = new DataView(data.buffer);
  view.setUint32(0, 40, true);
  view.setInt32(4, width, true);
  view.setInt32(8, height * 2, true);
  view.setUint16(12, 1, true);
  view.setUint16(14, bitCount, true);
  return data;
}

/**
 * Builds an ICO file by hand from frames, independently of `packIco()`.
 *
 * @param frames - The frame data.
 * @param type - The resource type.
 * @returns The ICO bytes.
 */
export function ico(frames: readonly Uint8Array[], type = 1): Uint8Array {
  const directory = 6 + 16 * frames.length;
  const data = new Uint8Array(directory + frames.reduce((sum, frame) => sum + frame.length, 0));
  const view = new DataView(data.buffer);
  view.setUint16(2, type, true);
  view.setUint16(4, frames.length, true);
  let offset = directory;
  for (const [index, frame] of frames.entries()) {
    view.setUint32(6 + 16 * index + 8, frame.length, true);
    view.setUint32(6 + 16 * index + 12, offset, true);
    data.set(frame, offset);
    offset += frame.length;
  }
  return data;
}
