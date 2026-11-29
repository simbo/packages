const REPEATED_SLASHES = /\/{2,}/g;
const URL_SCHEME = /^[a-z][\d+.a-z-]*:\/\//i;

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
 * Removes all leading slashes from a path.
 *
 * @param path - The path to change.
 * @returns The path without leading slashes.
 */
export function withoutLeadingSlash(path: string): string {
  let start = 0;
  while (path[start] === '/') start++;
  return path.slice(start);
}

/**
 * Removes all trailing slashes from a path.
 *
 * @param path - The path to change.
 * @returns The path without trailing slashes.
 */
export function withoutTrailingSlash(path: string): string {
  // A loop instead of /\/+$/, which takes quadratic time for long runs of slashes before other characters.
  let end = path.length;
  while (path[end - 1] === '/') end--;
  return path.slice(0, end);
}

/**
 * Removes all leading and trailing slashes from a path.
 *
 * @param path - The path to change.
 * @returns The path without leading and trailing slashes.
 */
export function withoutSlashes(path: string): string {
  return withoutLeadingSlash(withoutTrailingSlash(path));
}

/**
 * Joins path parts with single slashes.
 *
 * Arrays are flattened one level and empty strings are ignored. The slashes
 * between the parts are reduced to one, and parts that consist only of slashes
 * add nothing between other parts. A leading slash of the first part and a
 * trailing slash of the last part are kept as one slash each. Slashes inside a
 * part are kept; use {@link collapseSlashes} to reduce them as well.
 *
 * @param parts - The path parts or arrays of path parts.
 * @returns The joined path.
 */
export function slashJoin(...parts: (string | readonly string[])[]): string {
  const flatParts = parts.flat().filter(part => part !== '');
  const first = flatParts.at(0);
  const last = flatParts.at(-1);
  if (first === undefined || last === undefined) return '';
  const inner = flatParts
    .map(part => withoutSlashes(part))
    .filter(part => part !== '')
    .join('/');
  const leading = hasLeadingSlash(first) ? '/' : '';
  const trailing = inner !== '' && hasTrailingSlash(last) ? '/' : '';
  return `${leading}${inner}${trailing}`;
}

/**
 * Reduces every sequence of slashes in a path or URL to a single slash.
 *
 * The slashes after a URL scheme, such as `https://` or `file:///`, are kept.
 *
 * @param path - The path or URL to change.
 * @returns The path with single slashes.
 */
export function collapseSlashes(path: string): string {
  const scheme = URL_SCHEME.exec(path)?.[0] ?? '';
  return scheme + path.slice(scheme.length).replaceAll(REPEATED_SLASHES, '/');
}
