/**
 * The level of a Markdown heading.
 */
export type ChangelogHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The options of `findChangelogSection()` and `getChangelogSection()`.
 */
export interface ChangelogSectionOptions {
  /**
   * The level of the version headings. `auto` accepts version headings at any
   * level; a number accepts only headings of that level.
   *
   * @default 'auto'
   */
  headingLevel?: 'auto' | ChangelogHeadingLevel;
}

/**
 * The section of one version in a changelog.
 */
export interface ChangelogSection {
  /**
   * The heading text without `#`, such as `[1.2.3] - 2026-01-01`.
   */
  heading: string;

  /**
   * The level of the heading.
   */
  level: ChangelogHeadingLevel;

  /**
   * The version as written in the heading, without brackets and words like
   * `Version`, but with a `v` prefix if the heading has one, such as `1.2.3`,
   * `v1.2.3` or `Unreleased`.
   */
  version: string;

  /**
   * The content of the section without its heading, with LF line endings and
   * without blank lines at both ends. Empty if the section has no content.
   */
  body: string;

  /**
   * The 1-based line number of the heading.
   */
  line: number;
}

/**
 * Why no section can be returned.
 *
 * - `missing`: the changelog has no section for the version
 * - `empty`: the section has no content
 * - `duplicate`: the changelog has more than one section for the version
 * - `invalid-version`: the requested version is not a version
 */
export type ChangelogSectionErrorReason = 'missing' | 'empty' | 'duplicate' | 'invalid-version';

/**
 * The details of a `ChangelogSectionError`.
 */
export interface ChangelogSectionErrorDetails {
  /**
   * Why no section can be returned.
   */
  reason: ChangelogSectionErrorReason;

  /**
   * The requested version, as given.
   */
  version: string;

  /**
   * The 1-based line numbers of the matching headings.
   */
  lines?: readonly number[];
}
