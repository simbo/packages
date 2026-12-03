import { ChangelogSectionError } from './changelog-section-error.js';
import type { ChangelogSection, ChangelogSectionOptions } from './changelog-utils.types.js';
import { findChangelogSection } from './find-changelog-section.js';

/**
 * Returns the section of one version in a Markdown changelog, like
 * `findChangelogSection()`, but fails if there is none or it is empty.
 *
 * @param changelog - The changelog text.
 * @param version - The version, such as `1.2.3`, `v1.2.3` or `Unreleased`.
 * @param options - Options for finding the section.
 * @returns The section, with a body that is not empty.
 * @throws {ChangelogSectionError} If the version is invalid, or the changelog has no, an empty, or more than one section for it.
 */
export function getChangelogSection(
  changelog: string,
  version: string,
  options: ChangelogSectionOptions = {},
): ChangelogSection {
  const section = findChangelogSection(changelog, version, options);
  if (section === undefined) {
    const { headingLevel = 'auto' } = options;
    const level = headingLevel === 'auto' ? '' : ` at heading level ${headingLevel}`;
    throw new ChangelogSectionError(`The changelog has no section for version ${version}${level}.`, {
      reason: 'missing',
      version,
    });
  }
  if (section.body === '') {
    throw new ChangelogSectionError(`The section for version ${version} (line ${section.line}) is empty.`, {
      reason: 'empty',
      version,
      lines: [section.line],
    });
  }
  return section;
}
