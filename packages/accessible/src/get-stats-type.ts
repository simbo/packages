import type { BigIntStats, Stats } from 'node:fs';

import type { PathType } from './path-type.types.js';

/**
 * Get the path type that the given `fs.Stats` object describes.
 *
 * Use it where the stats do not come from a path, such as for an opened file
 * handle (`fileHandle.stat()`, `fstat`), to get the same values as
 * `getPathType()`. Opening with `O_NOFOLLOW` and checking the handle leaves no
 * gap between the check and the use of the file.
 *
 * `'symlink'` only appears for `lstat` results: `stat` and `fstat` follow links
 * and describe their targets.
 *
 * @example
 * ```ts
 * import { constants } from 'node:fs';
 * import { open } from 'node:fs/promises';
 *
 * const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
 * if (getStatsType(await handle.stat()) !== 'file') {
 *   await handle.close();
 *   throw new Error(`Not a regular file: ${path}`);
 * }
 * ```
 * @param stats - The stats to map, from `stat`, `lstat`, or `fstat`, with or
 * without `bigint`.
 * @returns The path type, or `'unknown'` for a type that Node.js cannot name.
 */
export function getStatsType(stats: Stats | BigIntStats): PathType {
  if (stats.isFile()) return 'file';
  if (stats.isDirectory()) return 'directory';
  if (stats.isSymbolicLink()) return 'symlink';
  if (stats.isFIFO()) return 'fifo';
  if (stats.isSocket()) return 'socket';
  if (stats.isBlockDevice()) return 'block-device';
  if (stats.isCharacterDevice()) return 'character-device';
  return 'unknown';
}
