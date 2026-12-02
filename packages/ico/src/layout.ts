/**
 * The layout of an ICO file: a header, a directory with one entry per frame,
 * and the image data. All numbers are little-endian.
 */
export const ICO = {
  /**
   * The offsets of the header fields.
   */
  header: { reserved: 0, type: 2, count: 4 },

  /**
   * The bytes of the header.
   */
  headerSize: 6,

  /**
   * The offsets of the fields of a directory entry.
   */
  entry: { width: 0, height: 1, colors: 2, planes: 4, bitsPerPixel: 6, size: 8, offset: 12 },

  /**
   * The bytes of a directory entry.
   */
  entrySize: 16,

  /**
   * The resource type of icons; cursors are type 2.
   */
  iconType: 1,

  /**
   * The resource type of cursors.
   */
  cursorType: 2,

  /**
   * The largest width and height of a frame, written as 0 in its entry.
   */
  maxSize: 256,

  /**
   * The largest number of frames.
   */
  maxFrames: 0xff_ff,
} as const;
