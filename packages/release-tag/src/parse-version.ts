import { parse } from 'semver';

import { ReleaseTagError } from './release-tag-error.js';
import type { ParsedVersion } from './release-tag.types.js';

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
  const parsed = parse(version);
  const build = parsed?.build.length ? parsed.build.join('.') : undefined;
  if (parsed === null || version !== (build === undefined ? parsed.version : `${parsed.version}+${build}`)) {
    throw new ReleaseTagError(`"${version}" is not a SemVer 2.0.0 version like "1.2.3".`, {
      reason: 'invalid-version',
      part: 'version',
      value: version,
    });
  }
  const { major, minor, patch } = parsed;
  const [first] = parsed.prerelease;
  const prerelease = parsed.prerelease.length > 0 ? parsed.prerelease.join('.') : undefined;
  const prereleaseId = typeof first === 'string' ? first : undefined;
  return { version, major, minor, patch, prerelease, prereleaseId, build, isPrerelease: prerelease !== undefined };
}
