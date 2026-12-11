import { lstat } from 'node:fs/promises';

/**
 * Check if the given path is a symbolic link, without following it.
 *
 * Unlike the other checks, which follow symbolic links, this one tells a
 * symbolic link apart from its target, and is also `true` for a broken link.
 *
 * Only the last component of the path is checked: links in parent directories
 * are followed, and a trailing slash resolves the link, like `test -L`.
 *
 * @param path - The path to check.
 * @returns A promised boolean indicating if the path is a symbolic link.
 */
export async function isSymbolicLink(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isSymbolicLink();
  } catch {
    return false;
  }
}
