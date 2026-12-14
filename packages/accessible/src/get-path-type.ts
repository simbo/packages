import { lstat } from 'node:fs/promises';

import { getStatsType } from './get-stats-type.js';
import type { PathType } from './path-type.types.js';

const MISSING_PATH_CODES = new Set(['ENOENT', 'ENOTDIR']);

/**
 * Get the type of the given path with a single `lstat`, without following it.
 *
 * Unlike the other checks, which return `false` for any error, this one returns
 * `undefined` only for a missing path and rethrows every other error, such as
 * `EACCES` or `ELOOP`.
 *
 * Only the last component of the path is not followed: links in parent
 * directories are followed, and a trailing slash resolves the link. A trailing
 * slash after a file is a missing path (`ENOTDIR`), like `test -e`.
 *
 * To get the type of an opened file handle instead, use `getStatsType()`.
 *
 * @param path - The path to check.
 * @returns A promised path type, or `undefined` if the path does not exist.
 * @throws {Error} If `lstat` fails for any other reason than a missing path.
 */
export async function getPathType(path: string): Promise<PathType | undefined> {
  let stats;
  try {
    stats = await lstat(path);
  } catch (error) {
    if (error instanceof Error && 'code' in error && MISSING_PATH_CODES.has(error.code as string)) {
      return undefined;
    }
    throw error;
  }

  return getStatsType(stats);
}
