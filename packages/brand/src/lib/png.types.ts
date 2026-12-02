/**
 * A chunk of a PNG file.
 */
export interface PngChunk {
  type: string;
  data: Buffer;
}

/**
 * The header of a PNG.
 */
export interface PngHeader {
  width: number;
  height: number;
  depth: number;
  colorType: number;
  interlace: number;
}
