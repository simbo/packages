import { parseVersion } from './parse-version.js';
import type { ComparableVersion } from './release-tag.types.js';

const NUMERIC_IDENTIFIER = /^\d+$/;

/**
 * Compares two numbers or two strings by their natural order.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @returns `-1` if `a` is lower, `1` if it is higher, else `0`.
 */
function compare<T extends number | string>(a: T, b: T): -1 | 0 | 1 {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/**
 * Compares two prerelease identifiers. Numeric identifiers are compared as
 * numbers and are lower than alphanumeric ones, which are compared in ASCII
 * order.
 *
 * Numeric identifiers have no leading zeros, so the longer one is the higher
 * one, and identifiers of equal length compare like their numbers. This is
 * exact beyond `Number.MAX_SAFE_INTEGER`.
 *
 * @param a - The first identifier.
 * @param b - The second identifier.
 * @returns `-1` if `a` is lower, `1` if it is higher, else `0`.
 */
function compareIdentifiers(a: string, b: string): -1 | 0 | 1 {
  const aIsNumeric = NUMERIC_IDENTIFIER.test(a);
  const bIsNumeric = NUMERIC_IDENTIFIER.test(b);
  if (aIsNumeric && bIsNumeric) return compare(a.length, b.length) || compare(a, b);
  if (aIsNumeric) return -1;
  if (bIsNumeric) return 1;
  return compare(a, b);
}

/**
 * Compares two prereleases. A version without prerelease is higher than one
 * with prerelease; otherwise the identifiers are compared in order, and a
 * shorter list is lower if all its identifiers are equal.
 *
 * @param a - The prerelease of the first version, or `undefined`.
 * @param b - The prerelease of the second version, or `undefined`.
 * @returns `-1` if `a` is lower, `1` if it is higher, else `0`.
 */
function comparePrereleases(a: string | undefined, b: string | undefined): -1 | 0 | 1 {
  if (a === undefined || b === undefined) {
    if (a === b) return 0;
    return a === undefined ? 1 : -1;
  }
  const aIdentifiers = a.split('.');
  const bIdentifiers = b.split('.');
  for (const [index, identifier] of aIdentifiers.entries()) {
    const other = bIdentifiers.at(index);
    if (other === undefined) return 1;
    const result = compareIdentifiers(identifier, other);
    if (result !== 0) return result;
  }
  return compare(aIdentifiers.length, bIdentifiers.length);
}

/**
 * Compares two SemVer 2.0.0 versions by their precedence, as defined in
 * section 11 of the specification.
 *
 * Major, minor and patch are compared as numbers, then the prerelease
 * identifiers; a version without prerelease is higher than one with
 * prerelease. Build metadata is ignored, so `1.2.3` and `1.2.3+sha.5` are
 * equal. The function can be used as a compare function of `Array#sort()`.
 *
 * @param a - The first version, as a string or its parts, such as the result of `parseVersion()`.
 * @param b - The second version, as a string or its parts, such as the result of `parseVersion()`.
 * @returns `-1` if `a` is lower than `b`, `1` if it is higher, else `0`.
 * @throws {ReleaseTagError} With the reason `invalid-version` if a version string is not valid.
 */
export function compareVersions(a: string | ComparableVersion, b: string | ComparableVersion): -1 | 0 | 1 {
  const first = typeof a === 'string' ? parseVersion(a) : a;
  const second = typeof b === 'string' ? parseVersion(b) : b;
  return (
    compare(first.major, second.major) ||
    compare(first.minor, second.minor) ||
    compare(first.patch, second.patch) ||
    comparePrereleases(first.prerelease, second.prerelease)
  );
}
