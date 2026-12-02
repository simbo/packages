/**
 * The image format of an ICO frame.
 */
export type IcoFrameFormat = 'bmp' | 'png';

/**
 * A frame of an ICO file.
 */
export interface IcoFrame {
  /**
   * The width in pixels, read from the image, not from the directory.
   */
  width: number;

  /**
   * The height in pixels, read from the image, not from the directory. For a
   * BMP frame, it is half the height in its header, which counts the
   * transparency mask as well.
   */
  height: number;

  /**
   * The bits per pixel: for a PNG frame, the channels times the bit depth, or
   * the bit depth for indexed color; for a BMP frame, its bit count.
   */
  bitsPerPixel: number;

  /**
   * The image format of the frame.
   */
  format: IcoFrameFormat;

  /**
   * The image data: a complete PNG file, or a BMP without its file header. A
   * view of the ICO file, not a copy.
   */
  data: Uint8Array;
}
