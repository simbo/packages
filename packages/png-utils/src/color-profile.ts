import { readChunks } from './chunks.js';

/**
 * Returns the color profile that a PNG file declares.
 *
 * @param png - The PNG file.
 * @returns `sRGB` for an `sRGB` chunk, the profile name of an `iCCP` chunk, or `undefined`; if both are present, the first wins.
 * @throws {Error} If the file is not a valid PNG, as {@link readChunks} checks, or its `iCCP` chunk has no profile name.
 */
export function colorProfile(png: Uint8Array): string | undefined {
  for (const { type, data } of readChunks(png)) {
    if (type === 'sRGB') return 'sRGB';
    if (type === 'iCCP') {
      const end = data.indexOf(0);
      if (end < 1) throw new Error('The iCCP chunk has no profile name');
      // Profile names are Latin-1, one code point per byte.
      return String.fromCodePoint(...data.subarray(0, end));
    }
  }
  return undefined;
}
