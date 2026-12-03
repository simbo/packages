import { ChangelogSectionError } from './changelog-section-error.js';
import type { ChangelogSection, ChangelogSectionOptions } from './changelog-utils.types.js';
import type { ChangelogHeading, ChangelogLine } from './internal.types.js';
import { normalizeVersion, scanChangelog } from './scan-changelog.js';

const REQUESTED_VERSION = /^(?:v?[0-9A-Za-z][0-9A-Za-z.+-]*)$/u;

const LINK_REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:[ \t]*\S/u;

const MINOR_LINE = /^(?<line>\d+\.\d+)\./u;

/**
 * Finds the section of one version in a Markdown changelog.
 *
 * Version headings are ATX headings whose text starts with the version,
 * optionally after `v`, `Version ` or `Release `, optionally as link text or
 * link, followed by the end of the text or a separator. That covers
 * Changesets, Keep a Changelog, release-please, standard-version, git-cliff
 * and plain headings like `## v1.2.3`. Headings in fenced code blocks and
 * HTML comments are ignored; comments in a section stay in its body.
 *
 * The version matches exactly: `1.2.3` matches neither `1.2.3-rc.1` nor
 * `1.2.30`. A leading `v` of the requested and the written version is ignored,
 * and `Unreleased` matches in any case.
 *
 * The section ends at the next version heading of any level, at the next
 * heading of a higher level, at the next heading of the same level, or at the
 * end of the changelog. A nested version heading continues over headings of
 * its own level, such as `### Bug Fixes` below the patch `### [9.3.2]` of
 * standard-version: a version heading is nested if the closest version heading
 * of another level before it has a lower level, such as `## [9.4.0]`, or the
 * closest one after it has a lower level and the same major and minor
 * version, such as `## [9.3.0]`. Its body
 * has no heading, LF line endings and no blank lines at both ends; a block of
 * link reference definitions at the end of the changelog is removed.
 *
 * @param changelog - The changelog text.
 * @param version - The version, such as `1.2.3`, `v1.2.3` or `Unreleased`.
 * @param options - Options for finding the section.
 * @returns The section, with an empty body if it has no content, or `undefined` if there is none.
 * @throws {ChangelogSectionError} If the version is invalid or the changelog has more than one section for it.
 */
export function findChangelogSection(
  changelog: string,
  version: string,
  options: ChangelogSectionOptions = {},
): ChangelogSection | undefined {
  if (!REQUESTED_VERSION.test(version)) {
    throw new ChangelogSectionError(
      `"${version}" is not a version (expected for example "1.2.3", "v1.2.3" or "Unreleased").`,
      { reason: 'invalid-version', version },
    );
  }
  const { headingLevel = 'auto' } = options;
  const requested = normalizeVersion(version);
  const lines = scanChangelog(changelog);
  const matches = lines
    .map((line, index) => ({ line, index }))
    .filter(
      ({ line }) =>
        line.heading?.version?.value === requested && (headingLevel === 'auto' || line.heading.level === headingLevel),
    );

  if (matches.length > 1) {
    const numbers = matches.map(({ index }) => index + 1);
    throw new ChangelogSectionError(
      `The changelog has several sections for version ${version} (lines ${numbers.join(', ')}).`,
      { reason: 'duplicate', version, lines: numbers },
    );
  }
  const match = matches.at(0);
  const heading = match?.line.heading;
  if (match === undefined || heading?.version === undefined) return undefined;

  return {
    heading: heading.text,
    level: heading.level,
    version: heading.version.written,
    body: readBody(lines, match.index, heading.level, isNested(lines, match.index, heading)),
    line: match.index + 1,
  };
}

/**
 * Reads the body of a section.
 *
 * @param lines - The lines of the changelog.
 * @param start - The index of the heading.
 * @param level - The level of the heading.
 * @param nested - Whether the heading is nested in a version heading of a lower level.
 * @returns The body.
 */
function readBody(lines: ChangelogLine[], start: number, level: number, nested: boolean): string {
  const offset = lines
    .slice(start + 1)
    .findIndex(
      ({ heading }) =>
        heading !== undefined &&
        (heading.version !== undefined || heading.level < level || (heading.level === level && !nested)),
    );
  const end = offset === -1 ? lines.length : start + 1 + offset;
  const body = lines.slice(start + 1, end);
  const isBlank = (line: ChangelogLine): boolean => line.text.trim() === '';
  if (end === lines.length) {
    for (let line = body.at(-1); line !== undefined; line = body.at(-1)) {
      if (line.verbatim || !(isBlank(line) || LINK_REFERENCE_DEFINITION.test(line.text))) break;
      body.pop();
    }
  }
  const first = body.findIndex(line => !isBlank(line));
  const last = body.findLastIndex(line => !isBlank(line));
  return first === -1
    ? ''
    : body
        .slice(first, last + 1)
        .map(({ text }) => text)
        .join('\n');
}

/**
 * Checks whether a version heading is nested in the section of a version
 * heading of a lower level: the closest version heading of another level
 * before it has a lower level, as `## [2.0.0]` before `### [1.0.1]`, or the
 * closest one after it has a lower level and the same major and minor
 * version, as `## [9.3.0]` after `### [9.3.2]`.
 *
 * @param lines - The lines of the changelog.
 * @param start - The index of the heading.
 * @param heading - The heading.
 * @returns Whether the heading is nested.
 */
function isNested(lines: ChangelogLine[], start: number, heading: ChangelogHeading): boolean {
  const before = closestOtherLevel(lines.slice(0, start).toReversed(), heading.level);
  if (before !== undefined && before.level < heading.level) return true;
  const after = closestOtherLevel(lines.slice(start + 1), heading.level);
  if (after === undefined || after.level > heading.level) return false;
  const minor = minorLine(heading);
  return minor !== undefined && minorLine(after) === minor;
}

/**
 * Finds the first version heading of another level.
 *
 * @param lines - The lines to search, in search order.
 * @param level - The level of the heading to compare with.
 * @returns The heading, or `undefined` if there is none.
 */
function closestOtherLevel(lines: ChangelogLine[], level: number): ChangelogHeading | undefined {
  return lines.find(({ heading }) => heading?.version !== undefined && heading.level !== level)?.heading;
}

/**
 * Returns the major and minor version of a version heading, such as `9.3`.
 *
 * @param heading - The heading.
 * @returns The major and minor version, or `undefined` if the version has none.
 */
function minorLine(heading: ChangelogHeading): string | undefined {
  return MINOR_LINE.exec(heading.version?.value ?? '')?.groups?.line;
}
