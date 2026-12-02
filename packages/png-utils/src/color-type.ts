/**
 * The color types of PNG, as {@link PngHeader.colorType} reads them from the
 * `IHDR` chunk.
 *
 * @example
 * ```ts
 * readHeader(png).colorType === PNG_COLOR_TYPE.trueColorAlpha; // -> true for RGBA
 * ```
 */
export const PNG_COLOR_TYPE = Object.freeze({
  /**
   * Grayscale: one gray sample per pixel.
   */
  grayscale: 0,

  /**
   * True color: red, green, and blue samples per pixel (RGB).
   */
  trueColor: 2,

  /**
   * Indexed color: one palette index per pixel, with a `PLTE` chunk.
   */
  indexedColor: 3,

  /**
   * Grayscale with alpha: a gray and an alpha sample per pixel.
   */
  grayscaleAlpha: 4,

  /**
   * True color with alpha: red, green, blue, and alpha samples per pixel
   * (RGBA).
   */
  trueColorAlpha: 6,
} as const);
