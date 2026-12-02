/**
 * The size and the bits per pixel of a PNG image.
 */
export interface PngSize {
  /**
   * The width in pixels.
   */
  width: number;

  /**
   * The height in pixels.
   */
  height: number;

  /**
   * The channels times the bit depth.
   */
  bitsPerPixel: number;
}
