import { globbyStream } from 'globby';

import type { Options } from './globby-has-matches.types.js';

export type * from './globby-has-matches.types.js';

/**
 * Glob using globby and exit early if there are any findings.
 *
 * Returns `true` if any file matches the given glob pattern(s).
 *
 * If a `matcher` function is provided, it will be used to filter the stream result.
 *
 * @param patterns - A glob pattern or list of patterns.
 * @param options - Optional globby options and a matcher function.
 * @returns A boolean indicating whether any matching file was found.
 */
export async function globbyHasMatches(patterns: string | string[], options: Options = {}): Promise<boolean> {
  const { matcher, ...globbyOptions } = options;

  for await (const data of globbyStream(patterns, globbyOptions)) {
    const path = typeof data === 'string' ? data : String(data);
    if (typeof matcher === 'function') {
      if (await matcher(path)) {
        return true;
      }
    } else {
      return true;
    }
  }

  return false;
}
