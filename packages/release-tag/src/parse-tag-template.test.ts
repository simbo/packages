import { describe, expect, it } from 'vitest';

import { parseTagTemplate } from './parse-tag-template.js';
import type { TagTemplateErrorReason } from './release-tag.types.js';
import { TagTemplateError } from './tag-template-error.js';

describe('parseTagTemplate()', () => {
  it('defaults to v{version}', () => {
    expect(parseTagTemplate()).toEqual({
      format: 'v{version}',
      segments: [
        { type: 'literal', value: 'v' },
        { type: 'placeholder', name: 'version' },
      ],
      placeholders: new Set(['version']),
    });
  });

  it('parses every placeholder', () => {
    const template = parseTagTemplate('{dir}-{name}/{slug}@{version}');

    expect(template.segments).toEqual([
      { type: 'placeholder', name: 'dir' },
      { type: 'literal', value: '-' },
      { type: 'placeholder', name: 'name' },
      { type: 'literal', value: '/' },
      { type: 'placeholder', name: 'slug' },
      { type: 'literal', value: '@' },
      { type: 'placeholder', name: 'version' },
    ]);
    expect(template.placeholders).toEqual(new Set(['dir', 'name', 'slug', 'version']));
  });

  it('returns a frozen template', () => {
    expect(Object.isFrozen(parseTagTemplate('{name}/v{version}'))).toBe(true);
  });

  it.each<[string, TagTemplateErrorReason]>([
    ['', 'empty'],
    ['v{version', 'unbalanced-braces'],
    ['v{{version}', 'unbalanced-braces'],
    ['v}{version}', 'unbalanced-braces'],
    ['{version}}', 'unbalanced-braces'],
    ['{foo}/v{version}', 'unknown-placeholder'],
    ['{}/v{version}', 'unknown-placeholder'],
    ['{name}/v', 'missing-version'],
    ['{version}-{version}', 'duplicate-placeholder'],
    ['{name}/{name}/v{version}', 'duplicate-placeholder'],
    ['{dir}{version}', 'adjacent-placeholders'],
    ['release {version}', 'forbidden-character'],
    ['v~{version}', 'forbidden-character'],
    ['v^{version}', 'forbidden-character'],
    ['v:{version}', 'forbidden-character'],
    ['v?{version}', 'forbidden-character'],
    ['v*{version}', 'forbidden-character'],
    ['v[{version}', 'forbidden-character'],
    ['v\\{version}', 'forbidden-character'],
    ['v\t{version}', 'forbidden-character'],
    ['v\u{7F}{version}', 'forbidden-character'],
    ['{name}..{version}', 'forbidden-character'],
    ['/v{version}', 'invalid-ref'],
    ['{version}/', 'invalid-ref'],
    ['{name}//v{version}', 'invalid-ref'],
    ['{version}.', 'invalid-ref'],
    ['{version}.lock', 'invalid-ref'],
    ['{name}.lock/v{version}', 'invalid-ref'],
    ['{name}/.v{version}', 'invalid-ref'],
    ['.v{version}', 'invalid-ref'],
  ])('rejects %j (%s)', (format, reason) => {
    const error = (() => {
      try {
        parseTagTemplate(format);
      } catch (error_) {
        return error_;
      }
      return 'no error';
    })();

    expect(error).toBeInstanceOf(TagTemplateError);
    expect(error).toMatchObject({ format, reason });
  });

  it('names the problem in the message', () => {
    expect(() => parseTagTemplate('{dir}{version}')).toThrow(
      'The tag template "{dir}{version}" has two placeholders without text between them.',
    );
    expect(() => parseTagTemplate('v {version}')).toThrow(
      'The tag template "v {version}" makes tags like "v 1.0.0", which Git does not allow: the tag contains " ".',
    );
  });
});
