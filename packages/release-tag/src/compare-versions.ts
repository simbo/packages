import type { SemVer } from 'semver';

import type { ComparableVersion } from './release-tag.types.js';
import { toSemVer } from './to-semver.js';

/**
 * Parses a version for the comparison, as a string or from its parts.
 *
 * @param version - The version, as a string or its parts.
 * @returns The parsed version.
 * @throws {ReleaseTagError} With the reason `invalid-version` if the version is not valid.
 */
function toComparable(version: string | ComparableVersion): SemVer {
  if (typeof version === 'string') return toSemVer(version);
  const { major, minor, patch, prerelease } = version;
  return toSemVer(`${major}.${minor}.${patch}${prerelease === undefined ? '' : `-${prerelease}`}`);
}

/**
 * Compares two SemVer 2.0.0 versions by their precedence, as defined in
 * section 11 of the specification, by `semver`, like npm.
 *
 * Major, minor and patch are compared as numbers, then the prerelease
 * identifiers; a version without prerelease is higher than one with
 * prerelease. Build metadata is ignored, so `1.2.3` and `1.2.3+sha.5` are
 * equal. Like npm, numeric prerelease identifiers beyond
 * `Number.MAX_SAFE_INTEGER` are not compared exactly. The function can be used
 * as a compare function of `Array#sort()`.
 *
 * @param a - The first version, as a string or its parts, such as the result of `parseVersion()`.
 * @param b - The second version, as a string or its parts, such as the result of `parseVersion()`.
 * @returns `-1` if `a` is lower than `b`, `1` if it is higher, else `0`.
 * @throws {ReleaseTagError} With the reason `invalid-version` if a version, as a string or built from its parts, is not valid.
 */
export function compareVersions(a: string | ComparableVersion, b: string | ComparableVersion): -1 | 0 | 1 {
  return toComparable(a).compare(toComparable(b));
}
