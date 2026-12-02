/**
 * The decoded pixels of an image.
 */
export interface Pixels {
  width: number;
  height: number;

  /**
   * The pixels as red, green, blue, and alpha, four bytes each, row by row.
   */
  pixels: Buffer;
}
