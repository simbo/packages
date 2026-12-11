import { posix, sep } from 'node:path';

/**
 * Converts a relative path to forward slashes, as GitHub expects for the file
 * of an annotation, also on Windows runners.
 *
 * @param path - The relative path with the separators of the platform.
 * @param separator - The separator of the platform; `path.sep` by default.
 * @returns The path with forward slashes.
 */
export function toPosixPath(path: string, separator: string = sep): string {
  return path.split(separator).join(posix.sep);
}
