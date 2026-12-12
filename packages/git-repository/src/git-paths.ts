import type { Buffer } from 'node:buffer';

import type { PathOptions } from './git-repository.types.js';

/**
 * The pathspec of the current directory, for a query without paths.
 */
const CURRENT_DIRECTORY = '.';

/**
 * The byte that separates the entries of Git output with `-z`.
 */
const NUL = 0;

/**
 * Turns paths into literal pathspecs, so that Git does not expand wildcards
 * or read a path that starts with `:` as pathspec magic.
 *
 * @param options - The paths to limit a query to.
 * @returns The pathspecs, `.` without paths, or none for an empty list.
 */
export function toPathspecs(options: PathOptions): string[] {
  const { paths } = options;
  return paths === undefined ? [CURRENT_DIRECTORY] : paths.map(path => `:(literal)${path}`);
}

/**
 * Splits the NUL-separated output of Git into its non-empty entries, as raw
 * bytes. The output is read untrimmed, so that paths keep leading or trailing
 * spaces, and undecoded, so that paths can be compared by their bytes.
 *
 * @param output - The output of Git with `-z`.
 * @returns The entries.
 */
export function splitNul(output: Buffer): Buffer[] {
  const entries: Buffer[] = [];
  let start = 0;
  while (start < output.length) {
    const end = output.indexOf(NUL, start);
    const stop = end === -1 ? output.length : end;
    if (stop > start) entries.push(output.subarray(start, stop));
    start = stop + 1;
  }
  return entries;
}
