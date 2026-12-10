import { parse, type SemVer } from 'semver';

import { ReleaseTagError } from './release-tag-error.js';

/**
 * A leading `v` or `=`, which `semver` accepts or strips.
 */
const PREFIX = /^[v=]/;

/**
 * Parses a strict SemVer 2.0.0 version without prefix with `semver`.
 *
 * Unlike `semver`, it rejects a leading `v` or `=` and surrounding
 * whitespace.
 *
 * @param version - The version, such as `1.2.3-beta.1+sha.5`.
 * @returns The parsed version.
 * @throws {ReleaseTagError} With the reason `invalid-version` if the version is not valid.
 */
export function toSemVer(version: string): SemVer {
  const parsed = PREFIX.test(version) || version.trim() !== version ? undefined : parse(version);
  if (!parsed) {
    throw new ReleaseTagError(`"${version}" is not a SemVer 2.0.0 version like "1.2.3".`, {
      reason: 'invalid-version',
      part: 'version',
      value: version,
    });
  }
  return parsed;
}
