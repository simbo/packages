import { findRefNameProblem, FORBIDDEN_CHARACTER } from './git-ref.js';
import type { TagPlaceholder, TagTemplate, TagTemplateSegment } from './release-tag.types.js';
import { TagTemplateError } from './tag-template-error.js';

const PLACEHOLDERS: ReadonlySet<string> = new Set<TagPlaceholder>(['name', 'slug', 'dir', 'version']);

const VERSION = '{version}';

const PLACEHOLDER_LIST = '{name}, {slug}, {dir} or {version}';

/**
 * Sample values to check the literal text of a template in place. They start
 * and end with a letter or digit, like every valid value, so a problem of the
 * sample tag comes from the literal text.
 */
const SAMPLE: Record<TagPlaceholder, string> = { name: 'a', slug: 'a', dir: 'a', version: '1.0.0' };

/**
 * Character sequences that Git does not allow in tag names. `@{` cannot occur
 * in literal text, because `{` starts a placeholder.
 */
const FORBIDDEN_SEQUENCES = ['..'];

/**
 * Parses and validates a tag template.
 *
 * A template consists of literal text and the placeholders `{name}` (npm
 * package name with an optional scope), `{slug}` (the name without scope),
 * `{dir}` (the workspace folder) and `{version}` (the SemVer 2.0.0 version
 * without prefix). `{version}` must occur exactly once, every other
 * placeholder at most once, and two placeholders must be separated by literal
 * text. Literal text must not contain characters that Git forbids in tag
 * names, and every tag of the template must be a valid Git ref name: no
 * leading or trailing `/`, no `//`, no trailing `.`, and no path component
 * that starts with `.` or ends with `.lock`.
 *
 * @param format - The template, such as `v{version}` or `{name}/v{version}`.
 * @returns The validated template.
 * @throws {TagTemplateError} If the template is invalid.
 */
export function parseTagTemplate(format = 'v{version}'): TagTemplate {
  if (format === '') throw new TagTemplateError('The tag template is empty.', format, 'empty');

  const segments: TagTemplateSegment[] = [];
  const placeholders = new Set<TagPlaceholder>();
  let position = 0;
  while (position < format.length) {
    const open = format.indexOf('{', position);
    const literal = format.slice(position, open === -1 ? undefined : open);
    if (literal !== '') segments.push(checkLiteral(format, literal));
    if (open === -1) break;
    const close = format.indexOf('}', open);
    const placeholder = checkPlaceholder(format, close === -1 ? undefined : format.slice(open + 1, close));
    if (placeholders.has(placeholder)) {
      throw new TagTemplateError(
        `The tag template "${format}" has "{${placeholder}}" more than once.`,
        format,
        'duplicate-placeholder',
      );
    }
    if (segments.at(-1)?.type === 'placeholder') {
      throw new TagTemplateError(
        `The tag template "${format}" has two placeholders without text between them.`,
        format,
        'adjacent-placeholders',
      );
    }
    placeholders.add(placeholder);
    segments.push({ type: 'placeholder', name: placeholder });
    position = close + 1;
  }

  if (!placeholders.has('version')) {
    throw new TagTemplateError(`The tag template "${format}" has no "${VERSION}".`, format, 'missing-version');
  }
  checkRefName(format, segments);
  return Object.freeze({ format, segments: Object.freeze(segments), placeholders });
}

/**
 * Checks that the tags of a template are valid Git ref names, with sample
 * values for the placeholders.
 *
 * @param format - The template, for messages.
 * @param segments - The segments of the template.
 * @throws {TagTemplateError} If a tag of the template is no valid Git ref name.
 */
function checkRefName(format: string, segments: readonly TagTemplateSegment[]): void {
  const sample = segments.map(segment => (segment.type === 'literal' ? segment.value : SAMPLE[segment.name])).join('');
  const problem = findRefNameProblem(sample);
  if (problem !== undefined) {
    throw new TagTemplateError(
      `The tag template "${format}" makes tags like "${sample}", which Git does not allow: the tag ${problem}.`,
      format,
      'invalid-ref',
    );
  }
}

/**
 * Validates the name of a placeholder.
 *
 * @param format - The template, for messages.
 * @param name - The text between `{` and `}`, or `undefined` if there is no `}`.
 * @returns The placeholder.
 * @throws {TagTemplateError} If the braces are unbalanced or the placeholder is unknown.
 */
function checkPlaceholder(format: string, name: string | undefined): TagPlaceholder {
  if (name === undefined || name.includes('{')) {
    throw new TagTemplateError(`The tag template "${format}" has a "{" without "}".`, format, 'unbalanced-braces');
  }
  if (!PLACEHOLDERS.has(name)) {
    throw new TagTemplateError(
      `The tag template "${format}" has the unknown placeholder "{${name}}" (expected ${PLACEHOLDER_LIST}).`,
      format,
      'unknown-placeholder',
    );
  }
  return name as TagPlaceholder;
}

/**
 * Validates literal text of a template.
 *
 * @param format - The template, for messages.
 * @param literal - The literal text.
 * @returns The literal segment.
 * @throws {TagTemplateError} If the text has a `}` or characters that Git forbids.
 */
function checkLiteral(format: string, literal: string): TagTemplateSegment {
  if (literal.includes('}')) {
    throw new TagTemplateError(`The tag template "${format}" has a "}" without "{".`, format, 'unbalanced-braces');
  }
  const forbidden =
    FORBIDDEN_CHARACTER.exec(literal)?.[0] ?? FORBIDDEN_SEQUENCES.find(sequence => literal.includes(sequence));
  if (forbidden !== undefined) {
    throw new TagTemplateError(
      `The tag template "${format}" has ${JSON.stringify(forbidden)}, which Git does not allow in tag names.`,
      format,
      'forbidden-character',
    );
  }
  return { type: 'literal', value: literal };
}
