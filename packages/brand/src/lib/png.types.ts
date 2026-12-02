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
