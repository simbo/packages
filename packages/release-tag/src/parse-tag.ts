import { GIT_REFS_PREFIX, GIT_REFS_TAGS_PREFIX } from '@simbo/git-refs';

import { formatTag } from './format-tag.js';
import { parseTagTemplate } from './parse-tag-template.js';
import { parseVersion } from './parse-version.js';
import { ReleaseTagError } from './release-tag-error.js';
import type {
  ParsedReleaseTag,
  ParseTagOptions,
  ReleaseTagCandidate,
  TagPlaceholder,
  TagTemplate,
  TagTemplateSegment,
} from './release-tag.types.js';
import { assertTagName, invalidValueError, isValidValue, slugOf } from './values.js';

/**
 * Example values, to show a matching tag in messages.
 */
const EXAMPLE = { name: 'name', dir: 'name', version: '1.2.3' };

/**
 * Parses a release tag by a template into its parts.
 *
 * The tag is trimmed, and one leading `refs/tags/` is removed; other refs,
 * such as `refs/heads/main`, fail unless they match the template as a tag
 * name, such as `refs/v1.2.3` for a package named `refs`. Every way to split the tag into the
 * segments of the template is considered, and exactly one must have only
 * valid values. That resolves scoped names: `@scope/vue/v1.2.3` with
 * `{name}/v{version}` has the name `@scope/vue`, because `@scope` is no valid
 * name.
 *
 * @param template - The template, as a string or as returned by `parseTagTemplate()`.
 * @param tag - The tag, such as `@scope/name/v1.2.3` or `refs/tags/v1.2.3`.
 * @param options - Options for parsing.
 * @returns The parts of the tag; parts that the template does not contain are `undefined`.
 * @throws {TagTemplateError} If the template is invalid.
 * @throws {ReleaseTagError} If the tag is empty, not a tag ref, no valid Git ref name, does not match, is ambiguous, or is a prerelease without `allowPrerelease`.
 */
export function parseTag(template: string | TagTemplate, tag: string, options: ParseTagOptions = {}): ParsedReleaseTag {
  const parsedTemplate = typeof template === 'string' ? parseTagTemplate(template) : template;
  const name = stripTagRef(tag.trim());
  assertTagName(name);

  const splits = findSplits(parsedTemplate.segments, name, 0);
  const valid = splits.filter(candidate => isValidSplit(candidate));
  if (valid.length > 1) throw ambiguousError(name, parsedTemplate.format, valid);
  const split = valid.at(0);
  if (split === undefined) {
    throw isOtherRef(tag.trim(), name) ? otherRefError(name) : noMatchError(name, parsedTemplate, splits);
  }

  const version = parseVersion(split.version ?? '');
  const result: ParsedReleaseTag = {
    tag: name,
    ...version,
    name: split.name,
    slug: split.slug ?? (split.name === undefined ? undefined : slugOf(split.name)),
    dir: split.dir,
  };
  if (formatTag(parsedTemplate, { ...split, version: version.version }) !== name) {
    throw new Error(`Internal error: "${name}" does not rebuild from its parts.`);
  }
  if (version.isPrerelease && options.allowPrerelease !== true) {
    throw new ReleaseTagError(`"${name}" has the prerelease version "${version.version}", which is not allowed.`, {
      reason: 'prerelease',
      tag: name,
      part: 'version',
      value: version.version,
    });
  }
  return result;
}

/**
 * Removes one leading `refs/tags/` and rejects empty tags.
 *
 * @param tag - The trimmed tag.
 * @returns The tag name.
 * @throws {ReleaseTagError} If the tag is empty.
 */
function stripTagRef(tag: string): string {
  const name = tag.startsWith(GIT_REFS_TAGS_PREFIX) ? tag.slice(GIT_REFS_TAGS_PREFIX.length) : tag;
  if (name === '') throw new ReleaseTagError('The tag is empty.', { reason: 'empty', tag });
  return name;
}

/**
 * Checks whether a tag is a ref other than `refs/tags/…`, such as a branch.
 *
 * @param tag - The trimmed tag as given.
 * @param name - The tag without `refs/tags/`.
 * @returns Whether the tag is another ref.
 */
function isOtherRef(tag: string, name: string): boolean {
  return name === tag && tag.startsWith(GIT_REFS_PREFIX);
}

/**
 * Creates the error for a ref other than `refs/tags/…`.
 *
 * @param tag - The ref.
 * @returns The error.
 */
function otherRefError(tag: string): ReleaseTagError {
  return new ReleaseTagError(`"${tag}" is not a tag ref; only "${GIT_REFS_TAGS_PREFIX}" refs are accepted.`, {
    reason: 'not-a-tag',
    tag,
  });
}

/**
 * Finds every way to split a tag into the segments of a template, without
 * validating the values.
 *
 * @param segments - The remaining segments.
 * @param tag - The tag.
 * @param position - The position in the tag where the segments start.
 * @returns The values of each split.
 */
function findSplits(segments: readonly TagTemplateSegment[], tag: string, position: number): ReleaseTagCandidate[] {
  const segment = segments.at(0);
  if (segment === undefined) return position === tag.length ? [{}] : [];
  const rest = segments.slice(1);
  if (segment.type === 'literal') {
    return tag.startsWith(segment.value, position) ? findSplits(rest, tag, position + segment.value.length) : [];
  }
  const next = rest.at(0);
  if (next === undefined) return position < tag.length ? [{ [segment.name]: tag.slice(position) }] : [];
  // A placeholder is always followed by a literal; it ends at one of its occurrences.
  const literal = next.type === 'literal' ? next.value : '';
  const splits: ReleaseTagCandidate[] = [];
  for (let end = tag.indexOf(literal, position + 1); end !== -1; end = tag.indexOf(literal, end + 1)) {
    for (const split of findSplits(rest, tag, end)) {
      splits.push({ [segment.name]: tag.slice(position, end), ...split });
    }
  }
  return splits;
}

/**
 * Checks whether every value of a split is valid and `slug` matches `name`.
 *
 * @param split - The values of a split.
 * @returns Whether the split is valid.
 */
function isValidSplit(split: ReleaseTagCandidate): boolean {
  const entries = Object.entries(split) as [TagPlaceholder, string][];
  return (
    entries.every(([part, value]) => isValidValue(part, value)) &&
    (split.name === undefined || split.slug === undefined || slugOf(split.name) === split.slug)
  );
}

/**
 * Creates the error for a tag with more than one valid split.
 *
 * @param tag - The tag.
 * @param format - The template.
 * @param splits - The valid splits.
 * @returns The error.
 */
function ambiguousError(tag: string, format: string, splits: ReleaseTagCandidate[]): ReleaseTagError {
  const described = splits.map(
    (split, index) =>
      `${index + 1}: ${Object.entries(split)
        .map(([part, value]) => `${part} "${value}"`)
        .join(', ')}`,
  );
  return new ReleaseTagError(
    `"${tag}" can be split in ${splits.length} ways by "${format}" (${described.join('; ')}); use a format with a unique separator.`,
    { reason: 'ambiguous', tag, candidates: splits },
  );
}

/**
 * Creates the error for a tag without a valid split. If the tag has exactly
 * one split with exactly one invalid value, the error names that value.
 *
 * @param tag - The tag.
 * @param template - The template.
 * @param splits - All splits, none of them valid.
 * @returns The error.
 */
function noMatchError(tag: string, template: TagTemplate, splits: ReleaseTagCandidate[]): ReleaseTagError {
  if (splits.length === 1) {
    const invalid = splits.flatMap(split =>
      (Object.entries(split) as [TagPlaceholder, string][]).filter(([part, value]) => !isValidValue(part, value)),
    );
    if (invalid.length === 1) {
      const [[part, value]] = invalid as [[TagPlaceholder, string]];
      return invalidValueError(part, value, tag);
    }
  }
  const example = formatTag(template, EXAMPLE);
  return new ReleaseTagError(
    `"${tag}" does not match the format "${template.format}" (expected a tag like "${example}").`,
    { reason: 'no-match', tag },
  );
}
