import { assertRefName } from './git-ref.js';
import { parseTagTemplate } from './parse-tag-template.js';
import { ReleaseTagError } from './release-tag-error.js';
import type { ReleaseTagParts, TagTemplate } from './release-tag.types.js';
import { invalidValueError, isValidValue, slugOf } from './values.js';

/**
 * Builds a tag from its parts by a template.
 *
 * Only the parts that the template contains are used and validated like
 * `parseTag()` does, so every built tag can be parsed again. `slug` is
 * derived from `name` if it is missing.
 *
 * @param template - The template, as a string or as returned by `parseTagTemplate()`.
 * @param parts - The parts of the tag.
 * @returns The tag, such as `@scope/name/v1.2.3`.
 * @throws {TagTemplateError} If the template is invalid.
 * @throws {ReleaseTagError} If a part is missing or invalid, `slug` is not `name` without scope, or the tag is no valid Git ref name.
 */
export function formatTag(template: string | TagTemplate, parts: ReleaseTagParts): string {
  const { segments } = typeof template === 'string' ? parseTagTemplate(template) : template;
  const { name, slug } = parts;
  if (name !== undefined && slug !== undefined && isValidValue('name', name) && slugOf(name) !== slug) {
    throw new ReleaseTagError(`The slug "${slug}" is not the name "${name}" without scope.`, {
      reason: 'inconsistent-slug',
      part: 'slug',
      value: slug,
    });
  }
  const values = { ...parts, slug: slug ?? (name === undefined ? undefined : slugOf(name)) };
  const tag = segments
    .map(segment => {
      if (segment.type === 'literal') return segment.value;
      const value = values[segment.name];
      if (value === undefined) {
        throw new ReleaseTagError(`The tag needs a value for "{${segment.name}}".`, {
          reason: 'missing-value',
          part: segment.name,
        });
      }
      if (!isValidValue(segment.name, value)) throw invalidValueError(segment.name, value);
      return value;
    })
    .join('');
  assertRefName(tag);
  return tag;
}
