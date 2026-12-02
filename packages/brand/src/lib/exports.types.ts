/**
 * Size and crop of an export.
 */
export interface ExportShape {
  size: number;
  round: boolean;
}

/**
 * How the exports of one image are named and checked.
 */
export interface ExportRules {
  /**
   * The start of every file name, such as `simbo-avatar`.
   */
  prefix: string;

  /**
   * Round exports whose circle may fill the canvas.
   */
  fullCircleSizes?: readonly number[];

  /**
   * The exports the build reads; each one missing is a problem.
   */
  required?: readonly ExportShape[];
}

/**
 * A pixel as red, green, blue, and alpha.
 */
export type Rgba = readonly [number, number, number, number];

/**
 * The result of cleaning and checking the exports of a folder.
 */
export interface CheckedExports {
  /**
   * The problems found, empty when every export is fine.
   */
  problems: string[];

  /**
   * Every export by file name, as it is in the folder afterwards.
   */
  files: ReadonlyMap<string, Buffer>;
}

/**
 * The decoded pixels of an export.
 */
export interface Pixels {
  width: number;
  height: number;
  pixels: Buffer;
}
