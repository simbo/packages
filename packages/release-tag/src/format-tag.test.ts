import { describe, expect, it } from 'vitest';

import { formatTag } from './format-tag.js';
import { parseTagTemplate } from './parse-tag-template.js';
import { ReleaseTagError } from './release-tag-error.js';
import { TagTemplateError } from './tag-template-error.js';

/**
 * Calls a function and returns what it throws.
 *
 * @param fn - The function.
 * @returns The thrown value, or `undefined`.
 */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('formatTag()', () => {
  it.each([
    ['v{version}', { version: '1.2.3' }, 'v1.2.3'],
    ['{name}/v{version}', { name: '@scope/name', version: '1.2.3' }, '@scope/name/v1.2.3'],
    ['{name}@{version}', { name: 'name', version: '1.2.3-beta.1+sha.5' }, 'name@1.2.3-beta.1+sha.5'],
    ['{dir}/v{version}', { dir: 'my.pkg_x', version: '1.2.3' }, 'my.pkg_x/v1.2.3'],
    ['{slug}/v{version}', { name: '@scope/name', version: '1.2.3' }, 'name/v1.2.3'],
    ['{slug}/v{version}', { slug: 'name', version: '1.2.3' }, 'name/v1.2.3'],
    ['{name}-{slug}-v{version}', { name: '@scope/name', slug: 'name', version: '1.2.3' }, '@scope/name-name-v1.2.3'],
  ])('formats %s with %j', (format, parts, tag) => {
    expect(formatTag(format, parts)).toBe(tag);
  });

  it('accepts a parsed template', () => {
    expect(formatTag(parseTagTemplate('{name}/v{version}'), { name: 'name', version: '1.2.3' })).toBe('name/v1.2.3');
  });

  it('ignores parts that the template does not contain', () => {
    expect(formatTag('v{version}', { name: 'Invalid Name', dir: '', version: '1.2.3' })).toBe('v1.2.3');
  });

  it('rejects an invalid template', () => {
    expect(thrown(() => formatTag('{dir}{version}', { version: '1.2.3' }))).toBeInstanceOf(TagTemplateError);
  });

  it.each([
    ['{name}/v{version}', { version: '1.2.3' }, { reason: 'missing-value', part: 'name' }],
    ['{dir}/v{version}', { name: 'name', version: '1.2.3' }, { reason: 'missing-value', part: 'dir' }],
    ['{name}/v{version}', { name: 'Name', version: '1.2.3' }, { reason: 'invalid-value', part: 'name', value: 'Name' }],
    ['{name}/v{version}', { name: '@scope/', version: '1.2.3' }, { reason: 'invalid-value', part: 'name' }],
    ['{dir}/v{version}', { dir: '.hidden', version: '1.2.3' }, { reason: 'invalid-value', part: 'dir' }],
    ['{slug}/v{version}', { slug: '@scope/name', version: '1.2.3' }, { reason: 'invalid-value', part: 'slug' }],
    ['v{version}', { version: 'v1.2.3' }, { reason: 'invalid-version', part: 'version', value: 'v1.2.3' }],
    ['{name}/v{version}', { name: 'my..pkg', version: '1.2.3' }, { reason: 'invalid-ref', tag: 'my..pkg/v1.2.3' }],
    ['{name}/v{version}', { name: 'my.lock', version: '1.2.3' }, { reason: 'invalid-ref', tag: 'my.lock/v1.2.3' }],
    [
      '{name}-{slug}-v{version}',
      { name: '@scope/name', slug: 'other', version: '1.2.3' },
      { reason: 'inconsistent-slug', part: 'slug', value: 'other' },
    ],
  ])('rejects %s with %j', (format, parts, details) => {
    const error = thrown(() => formatTag(format, parts));

    expect(error).toBeInstanceOf(ReleaseTagError);
    expect(error).toMatchObject(details);
  });

  it('names the expected characters', () => {
    expect(() => formatTag('{dir}/v{version}', { dir: 'My_Pkg', version: '1.2.3' })).toThrow(
      'The dir "My_Pkg" (expected lowercase letters, digits, ".", "_" and "-", starting with a letter or digit).',
    );
  });
});
