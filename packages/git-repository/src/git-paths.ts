import type { Buffer } from 'node:buffer';
import { posix } from 'node:path';

import { gitBuffer, type GitOptions } from '@simbo/git-exec';

import type { PathOptions } from './git-repository.types.js';
import type { TreeEntry } from './internal.types.js';

/**
 * The pathspec of the current directory, for a query without paths.
 */
const CURRENT_DIRECTORY = '.';

/**
 * The byte that separates the entries of Git output with `-z`.
 */
const NUL = 0;

/**
 * The object type of files and symbolic links in a tree.
 */
export const BLOB = 'blob';

/**
 * The fields before the path in an entry of `git ls-tree`: mode, type and object name.
 */
const ENTRY_FIELDS = 3;

/**
 * The name of the parent directory in a path.
 */
const PARENT_DIRECTORY = '..';

/**
 * The environment variables that change how Git matches pathspecs. Git
 * rejects them together with `--literal-pathspecs`, except
 * `GIT_NOGLOB_PATHSPECS`, which is removed for clarity.
 */
const PATHSPEC_VARIABLES = {
  GIT_GLOB_PATHSPECS: undefined,
  GIT_NOGLOB_PATHSPECS: undefined,
  GIT_ICASE_PATHSPECS: undefined,
};

/**
 * Turns paths into pathspecs for `gitWithLiteralPaths()`.
 *
 * @param options - The paths to limit a query to.
 * @returns The pathspecs, `.` without paths or for an empty path, or none for an empty list.
 */
export function toPathspecs(options: PathOptions): string[] {
  const { paths } = options;
  // Git rejects an empty pathspec, which `:(literal)` accepted for the directory itself.
  return paths === undefined ? [CURRENT_DIRECTORY] : paths.map(path => path || CURRENT_DIRECTORY);
}

/**
 * Runs a Git command whose pathspecs are matched literally, so that Git does
 * not expand wildcards or read a path that starts with `:` as pathspec magic.
 *
 * Passes `--literal-pathspecs` and removes the environment variables that
 * would change the matching or conflict with it, such as
 * `GIT_GLOB_PATHSPECS` and `GIT_ICASE_PATHSPECS`.
 *
 * @param args - The Git arguments, after the global options.
 * @param options - The directory and the environment variables of the command.
 * @returns The standard output as buffer.
 * @throws {GitError} if Git fails.
 */
export async function gitWithLiteralPaths(
  args: readonly string[],
  options: Pick<GitOptions, 'cwd' | 'env'>,
): Promise<Buffer> {
  const { cwd, env } = options;
  return gitBuffer(['--literal-pathspecs', ...args], { cwd, env: { ...env, ...PATHSPEC_VARIABLES } });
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

/**
 * Checks whether a normalized path can only name a directory, such as `.`,
 * `docs/` or `..`, for which `git ls-tree` lists the entries of the directory
 * instead of the directory itself.
 *
 * @param path - The normalized path.
 * @returns Whether the path names a directory.
 */
export function isDirectoryPath(path: string): boolean {
  return path === '.' || path.endsWith('/') || posix.basename(path) === PARENT_DIRECTORY;
}

/**
 * Parses an entry of `git ls-tree -z`, `<mode> <type> <object>\t<path>`.
 *
 * @param entry - The entry.
 * @returns The type, the object name and the path of the entry.
 */
export function parseTreeEntry(entry: Buffer): TreeEntry {
  const text = entry.toString('utf8');
  const tab = text.indexOf('\t');
  const [, type = '', object = ''] = text.slice(0, tab).split(' ', ENTRY_FIELDS);
  return { type, object, path: text.slice(tab + 1) };
}
