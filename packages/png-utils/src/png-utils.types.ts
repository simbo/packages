import type { PNG_COLOR_TYPE } from './color-type.js';

/**
 * A chunk of a PNG file.
 */
export interface PngChunk {
  /**
   * The four-letter chunk type, such as `IHDR`, `IDAT`, or `tEXt`.
   */
  type: string;

  /**
   * The chunk data, without the length, the type, and the CRC.
   */
  data: Uint8Array;
}

/**
 * The image header of a PNG file, read from its `IHDR` chunk.
 */
export interface PngHeader {
  /**
   * The width in pixels.
   */
  width: number;

  /**
   * The height in pixels.
   */
  height: number;

  /**
   * The bits per sample, or per palette index for indexed color: 1, 2, 4, 8,
   * or 16.
   */
  bitDepth: number;

  /**
   * The color type: 0 grayscale, 2 true color, 3 indexed color, 4 grayscale
   * with alpha, 6 true color with alpha; see {@link PNG_COLOR_TYPE}.
   */
  colorType: number;

  /**
   * The interlace method: 0 none, 1 Adam7.
   */
  interlace: number;
}

/**
 * Options for {@link stripMetadata}.
 */
export interface StripMetadataOptions {
  /**
   * Additional chunk types to keep, such as `iCCP`, `sRGB`, or `gAMA` to keep
   * the color information.
   *
   * @default []
   */
  keep?: readonly string[];
}

/**
 * A color type of PNG, one of the values of {@link PNG_COLOR_TYPE}.
 */
export type PngColorType = (typeof PNG_COLOR_TYPE)[keyof typeof PNG_COLOR_TYPE];
