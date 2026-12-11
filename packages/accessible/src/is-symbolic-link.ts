import { lstat } from 'node:fs/promises';

/**
 * Check if the given path is a symbolic link, without following it.
 *
 * Unlike the other checks, which follow symbolic links, this one tells a
 * symbolic link apart from its target, also from a broken link.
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
