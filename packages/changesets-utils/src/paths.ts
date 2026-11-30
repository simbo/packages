import { relative, sep } from 'node:path';

import type { Package } from '@changesets/types';

/**
 * Compares two strings for sorting, independent of the locale.
 *
 * @param a - The first string.
 * @param b - The second string.
 * @returns A negative number, zero, or a positive number.
 */
export function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/**
 * Returns the path of a changeset file relative to the root.
 *
 * @param id - The Changesets ID.
 * @returns The path, such as `.changeset/brave-cats-dance.md`.
 */
export function changesetFile(id: string): string {
  return `.changeset/${id}.md`;
}

/**
 * Returns a path relative to the root, with `/` as separator.
 *
 * @param rootDir - The root directory.
 * @param path - The absolute path.
 * @returns The relative path, `.` for the root itself.
 */
export function rootRelative(rootDir: string, path: string): string {
  return relative(rootDir, path).split(sep).join('/') || '.';
}

/**
 * Returns the directory of a package relative to the root, with `/` as separator.
 *
 * @param rootDir - The root directory.
 * @param pkg - The package.
 * @returns The relative directory, `.` for the root package.
 */
export function packageDir(rootDir: string, pkg: Package): string {
  return rootRelative(rootDir, pkg.dir);
}
