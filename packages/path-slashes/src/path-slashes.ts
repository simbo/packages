/**
 * Checks whether a path starts with a slash.
 *
 * @param path - The path to check.
 * @returns `true` if the path starts with a slash, otherwise `false`.
 */
export function hasLeadingSlash(path: string): boolean {
  return path.startsWith('/');
}

/**
 * Checks whether a path ends with a slash.
 *
 * @param path - The path to check.
 * @returns `true` if the path ends with a slash, otherwise `false`.
 */
export function hasTrailingSlash(path: string): boolean {
  return path.endsWith('/');
}

/**
 * Adds a leading slash to a path if it has none.
 *
 * @param path - The path to change.
 * @returns The path with a leading slash.
 */
export function withLeadingSlash(path: string): string {
  return hasLeadingSlash(path) ? path : `/${path}`;
}

/**
 * Adds a trailing slash to a path if it has none.
 *
 * @param path - The path to change.
 * @returns The path with a trailing slash.
 */
export function withTrailingSlash(path: string): string {
  return hasTrailingSlash(path) ? path : `${path}/`;
}

/**
 * Adds a leading and a trailing slash to a path where they are missing.
 *
 * @param path - The path to change.
 * @returns The path with a leading and a trailing slash.
 */
export function withSlashes(path: string): string {
  return withLeadingSlash(withTrailingSlash(path));
}

/**
 * Removes one leading slash from a path.
 *
 * @param path - The path to change.
 * @returns The path without its first leading slash.
 */
export function withoutLeadingSlash(path: string): string {
  return hasLeadingSlash(path) ? path.slice(1) : path;
}

/**
 * Removes one trailing slash from a path.
 *
 * @param path - The path to change.
 * @returns The path without its last trailing slash.
 */
export function withoutTrailingSlash(path: string): string {
  return hasTrailingSlash(path) ? path.slice(0, -1) : path;
}

/**
 * Removes one leading and one trailing slash from a path.
 *
 * @param path - The path to change.
 * @returns The path without its first leading and its last trailing slash.
 */
export function withoutSlashes(path: string): string {
  return withoutLeadingSlash(withoutTrailingSlash(path));
}

/**
 * Joins path parts with single slashes.
 *
 * Arrays are flattened one level. Slashes between the parts are reduced to one,
 * while the leading slash of the first part and the trailing slash of the last
 * part are kept.
 *
 * @param parts - The path parts or arrays of path parts.
 * @returns The joined path.
 */
export function slashJoin(...parts: (string | string[])[]): string {
  const flatParts = parts.flat();
  const lastIndex = flatParts.length - 1;
  return flatParts
    .map((part, index) => {
      if (index === 0) return index === lastIndex ? part : withoutTrailingSlash(part);
      if (index === lastIndex) return withoutLeadingSlash(part);
      return withoutSlashes(part);
    })
    .join('/');
}
