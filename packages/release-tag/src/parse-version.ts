import { ReleaseTagError } from './release-tag-error.js';
import type { ParsedVersion } from './release-tag.types.js';

/**
 * The regular expression of the SemVer 2.0.0 specification
 * (https://semver.org/#is-there-a-suggested-regular-expression-regex-to-check-a-semver-string),
 * with named groups.
 */
const SEMVER =
  /^(?<major>0|[1-9]\d*)\.(?<minor>0|[1-9]\d*)\.(?<patch>0|[1-9]\d*)(?:-(?<prerelease>(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+(?<build>[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

/**
 * Parses a strict SemVer 2.0.0 version without prefix.
 *
 * Major, minor and patch must be safe integers, so that they are exact as
 * numbers.
 *
 * @param version - The version, such as `1.2.3-beta.1+sha.5`.
 * @returns The parts of the version.
 * @throws {ReleaseTagError} With the reason `invalid-version` if the version is not valid.
 */
export function parseVersion(version: string): ParsedVersion {
  const groups: Record<string, string | undefined> = SEMVER.exec(version)?.groups ?? {};
  const major = Number(groups.major);
  const minor = Number(groups.minor);
  const patch = Number(groups.patch);
  if ([major, minor, patch].some(number => !Number.isSafeInteger(number))) {
    throw new ReleaseTagError(`"${version}" is not a SemVer 2.0.0 version like "1.2.3".`, {
      reason: 'invalid-version',
      part: 'version',
      value: version,
    });
  }
  const { prerelease, build } = groups;
  const prereleaseId = prerelease === undefined ? undefined : prereleaseIdOf(prerelease);
  return { version, major, minor, patch, prerelease, prereleaseId, build, isPrerelease: prerelease !== undefined };
}

/**
 * Gets the prerelease ID: the first prerelease identifier if it is not
 * numeric.
 *
 * @param prerelease - The prerelease identifiers, such as `beta.1`.
 * @returns The prerelease ID, such as `beta`, or `undefined`.
 */
function prereleaseIdOf(prerelease: string): string | undefined {
  const [first = ''] = prerelease.split('.', 1);
  return /^\d+$/.test(first) ? undefined : first;
}
