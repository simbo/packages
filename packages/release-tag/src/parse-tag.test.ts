import { describe, expect, it } from 'vitest';

import { formatTag } from './format-tag.js';
import { parseTagTemplate } from './parse-tag-template.js';
import { parseTag } from './parse-tag.js';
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

const stable = {
  version: '1.2.3',
  major: 1,
  minor: 2,
  patch: 3,
  prerelease: undefined,
  prereleaseId: undefined,
  build: undefined,
  isPrerelease: false,
};

describe('parseTag()', () => {
  it('parses a scoped package tag', () => {
    expect(parseTag('{name}/v{version}', '@scope/name/v1.2.3')).toEqual({
      tag: '@scope/name/v1.2.3',
      ...stable,
      name: '@scope/name',
      slug: 'name',
      dir: undefined,
    });
  });

  it('parses an unscoped package tag', () => {
    expect(parseTag('{name}/v{version}', 'name/v1.2.3')).toMatchObject({ name: 'name', slug: 'name' });
  });

  it('parses the default format', () => {
    expect(parseTag(parseTagTemplate(), 'v1.2.3')).toEqual({
      tag: 'v1.2.3',
      ...stable,
      name: undefined,
      slug: undefined,
      dir: undefined,
    });
  });

  it.each(['my.pkg', 'my_pkg', 'my-pkg', '0pkg'])('accepts the name %s', name => {
    expect(parseTag('{name}/v{version}', `@scope/${name}/v1.2.3`).name).toBe(`@scope/${name}`);
  });

  it('resolves the scope by valid values', () => {
    expect(parseTag('{name}/v{version}', '@scope/vue/v1.2.3')).toMatchObject({ name: '@scope/vue', slug: 'vue' });
  });

  it('resolves a "/v" inside the package name', () => {
    expect(parseTag('{name}/v{version}', '@scope/v1/v1.2.3')).toMatchObject({ name: '@scope/v1', version: '1.2.3' });
  });

  it('parses dir and slug', () => {
    expect(parseTag('{dir}/{slug}-v{version}', 'packages-x/name-v1.2.3')).toMatchObject({
      dir: 'packages-x',
      slug: 'name',
      name: undefined,
    });
  });

  it('checks that slug is name without scope', () => {
    expect(parseTag('{name}+{slug}@{version}', '@scope/name+name@1.2.3').slug).toBe('name');
    expect(thrown(() => parseTag('{name}+{slug}@{version}', '@scope/name+other@1.2.3'))).toMatchObject({
      reason: 'no-match',
    });
  });

  it('removes whitespace and one leading refs/tags/', () => {
    expect(parseTag('v{version}', ' refs/tags/v1.2.3\n').tag).toBe('v1.2.3');
  });

  it('accepts a prerelease with allowPrerelease', () => {
    expect(
      parseTag('{name}/v{version}', 'refs/tags/@scope/pkg/v1.2.3-beta.1+sha.5', { allowPrerelease: true }),
    ).toEqual({
      tag: '@scope/pkg/v1.2.3-beta.1+sha.5',
      version: '1.2.3-beta.1+sha.5',
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: 'beta.1',
      prereleaseId: 'beta',
      build: 'sha.5',
      isPrerelease: true,
      name: '@scope/pkg',
      slug: 'pkg',
      dir: undefined,
    });
  });

  it('returns the prerelease ID of the version', () => {
    expect(parseTag('v{version}', 'v2.0.0-rc', { allowPrerelease: true }).prereleaseId).toBe('rc');
    expect(parseTag('v{version}', 'v2.0.0-0', { allowPrerelease: true }).prereleaseId).toBeUndefined();
  });

  it('parses a tag that starts with refs/ if it matches the template', () => {
    expect(parseTag('{name}/v{version}', 'refs/v1.2.3')).toMatchObject({ tag: 'refs/v1.2.3', name: 'refs' });
    expect(parseTag('{name}/v{version}', 'refs/tags/refs/v1.2.3')).toMatchObject({ tag: 'refs/v1.2.3' });
  });

  it('accepts build metadata without allowPrerelease', () => {
    expect(parseTag('v{version}', 'v1.2.3+sha.5').build).toBe('sha.5');
  });

  it.each([
    ['v{version}', '', { reason: 'empty' }, 'The tag is empty.'],
    ['v{version}', ' '.repeat(3), { reason: 'empty' }, 'The tag is empty.'],
    ['v{version}', 'refs/tags/', { reason: 'empty' }, 'The tag is empty.'],
    [
      'v{version}',
      'refs/heads/main',
      { reason: 'not-a-tag', tag: 'refs/heads/main' },
      '"refs/heads/main" is not a tag ref; only "refs/tags/" refs are accepted.',
    ],
    [
      '{name}/v{version}',
      'my..pkg/v1.2.3',
      { reason: 'invalid-ref', tag: 'my..pkg/v1.2.3' },
      '"my..pkg/v1.2.3" is no valid Git tag name: it contains "..".',
    ],
    [
      'v{version}',
      'main',
      { reason: 'no-match', tag: 'main' },
      '"main" does not match the format "v{version}" (expected a tag like "v1.2.3").',
    ],
    [
      '{name}/v{version}',
      'v1.2.3',
      { reason: 'no-match' },
      '"v1.2.3" does not match the format "{name}/v{version}" (expected a tag like "name/v1.2.3").',
    ],
    [
      'v{version}',
      'v1.2',
      { reason: 'invalid-version', part: 'version', value: '1.2' },
      '"v1.2" has the version "1.2", which is not a SemVer 2.0.0 version like "1.2.3".',
    ],
    [
      '{dir}/v{version}',
      'My_Pkg/v1.2.3',
      { reason: 'invalid-value', part: 'dir', value: 'My_Pkg' },
      '"My_Pkg/v1.2.3" has the dir "My_Pkg" (expected lowercase letters, digits, ".", "_" and "-", starting with a letter or digit).',
    ],
    [
      '{dir}/v{version}',
      'My_Pkg/v1.2',
      { reason: 'no-match' },
      '"My_Pkg/v1.2" does not match the format "{dir}/v{version}" (expected a tag like "name/v1.2.3").',
    ],
    [
      'v{version}',
      'v1.2.3-beta.1',
      { reason: 'prerelease', value: '1.2.3-beta.1' },
      '"v1.2.3-beta.1" has the prerelease version "1.2.3-beta.1", which is not allowed.',
    ],
    [
      '{name}/v{version}',
      '@scope/name/v1.2.3-rc.1',
      { reason: 'prerelease' },
      '"@scope/name/v1.2.3-rc.1" has the prerelease version "1.2.3-rc.1", which is not allowed.',
    ],
  ])('rejects %j with %j', (format, tag, details, message) => {
    const error = thrown(() => parseTag(format, tag));

    expect(error).toBeInstanceOf(ReleaseTagError);
    expect(error).toMatchObject({ ...details, message });
  });

  it('rejects an ambiguous tag with its candidates', () => {
    const error = thrown(() => parseTag('{dir}-v{version}', 'a-v1.2.3-v1.2.3', { allowPrerelease: true }));

    expect(error).toBeInstanceOf(ReleaseTagError);
    expect(error).toMatchObject({
      reason: 'ambiguous',
      tag: 'a-v1.2.3-v1.2.3',
      candidates: [
        { dir: 'a', version: '1.2.3-v1.2.3' },
        { dir: 'a-v1.2.3', version: '1.2.3' },
      ],
      message:
        '"a-v1.2.3-v1.2.3" can be split in 2 ways by "{dir}-v{version}" (1: dir "a", version "1.2.3-v1.2.3"; 2: dir "a-v1.2.3", version "1.2.3"); use a format with a unique separator.',
    });
  });

  it('rejects an invalid template', () => {
    expect(thrown(() => parseTag('{version', 'v1.2.3'))).toBeInstanceOf(TagTemplateError);
  });

  describe('round trips', () => {
    it.each([
      ['v{version}', { version: '1.2.3' }],
      ['{dir}/v{version}', { dir: 'my-pkg', version: '0.1.0' }],
      ['{slug}/v{version}', { slug: 'my.pkg', version: '10.20.30' }],
      ['{name}@{version}', { name: '@scope/pkg', version: '1.2.3-beta.1+sha.5' }],
      ['{name}/v{version}', { name: '@scope/v1', version: '1.2.3' }],
      ['{name}/v{version}', { name: 'name_x', version: '2.0.0' }],
      ['{dir}--{name}--{version}', { dir: 'a-b', name: '@s-x/a-b', version: '1.0.0' }],
    ])('%s with %j', (format, parts) => {
      const tag = formatTag(format, parts);
      const parsed = parseTag(format, tag, { allowPrerelease: true });

      expect(parsed).toMatchObject(parts);
      expect(formatTag(format, { ...parsed, version: parsed.version })).toBe(tag);
    });
  });
});
