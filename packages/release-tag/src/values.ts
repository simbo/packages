import { parseVersion } from './parse-version.js';
import { ReleaseTagError } from './release-tag-error.js';
import type { TagPlaceholder } from './release-tag.types.js';

const SLUG = /^[a-z0-9][a-z0-9._-]*$/;

const NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

const CHARACTERS = 'lowercase letters, digits, ".", "_" and "-", starting with a letter or digit';

/**
 * The expectation of each part other than the version, for messages.
 */
const EXPECTED: Record<Exclude<TagPlaceholder, 'version'>, string> = {
  name: `a package name with an optional "@scope/", both of ${CHARACTERS}`,
  slug: CHARACTERS,
  dir: CHARACTERS,
};

/**
 * Checks whether a value is valid for a part of a tag.
 *
 * @param part - The placeholder.
 * @param value - The value.
 * @returns Whether the value is valid.
 */
export function isValidValue(part: TagPlaceholder, value: string): boolean {
  if (part === 'version') {
    try {
      parseVersion(value);
      return true;
    } catch {
      return false;
    }
  }
  return (part === 'name' ? NAME : SLUG).test(value);
}

/**
 * Creates the error for an invalid value of a part.
 *
 * @param part - The placeholder.
 * @param value - The invalid value.
 * @param tag - The tag that contains the value, if any.
 * @returns The error.
 */
export function invalidValueError(part: TagPlaceholder, value: string, tag?: string): ReleaseTagError {
  const subject = tag === undefined ? `The ${part}` : `"${tag}" has the ${part}`;
  return part === 'version'
    ? new ReleaseTagError(`${subject} "${value}", which is not a SemVer 2.0.0 version like "1.2.3".`, {
        reason: 'invalid-version',
        tag,
        part,
        value,
      })
    : new ReleaseTagError(`${subject} "${value}" (expected ${EXPECTED[part]}).`, {
        reason: 'invalid-value',
        tag,
        part,
        value,
      });
}

/**
 * Returns a package name without its scope.
 *
 * @param name - The package name.
 * @returns The name without `@scope/`.
 */
export function slugOf(name: string): string {
  return name.replace(/^@[^/]*\//, '');
}
