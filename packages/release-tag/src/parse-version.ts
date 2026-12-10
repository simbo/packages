import type { ParsedVersion } from './release-tag.types.js';
import { toSemVer } from './to-semver.js';

const NUMERIC_IDENTIFIER = /^\d+$/;

/**
 * Parses a strict SemVer 2.0.0 version without prefix, by `semver`, the
 * parser of npm.
 *
 * Unlike `semver`, it rejects a leading `v` or `=` and surrounding
 * whitespace. Major, minor and patch must be safe integers, and the version
 * must have at most 256 characters.
 *
 * @param version - The version, such as `1.2.3-beta.1+sha.5`.
 * @returns The parts of the version.
 * @throws {ReleaseTagError} With the reason `invalid-version` if the version is not valid.
 */
export function parseVersion(version: string): ParsedVersion {
  const parsed = toSemVer(version);
  const { major, minor, patch } = parsed;
  const prerelease = parsed.prerelease.length > 0 ? parsed.prerelease.join('.') : undefined;
  const build = parsed.build.length > 0 ? parsed.build.join('.') : undefined;
  // `semver` keeps numeric identifiers beyond the safe integer range as strings.
  const first = String(parsed.prerelease.at(0) ?? '');
  const prereleaseId = first === '' || NUMERIC_IDENTIFIER.test(first) ? undefined : first;
  return { version, major, minor, patch, prerelease, prereleaseId, build, isPrerelease: prerelease !== undefined };
}
