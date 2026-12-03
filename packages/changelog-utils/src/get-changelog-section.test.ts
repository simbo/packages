import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { ChangelogSectionError } from './changelog-section-error.js';
import { getChangelogSection } from './get-changelog-section.js';

/**
 * Calls a function and returns what it throws.
 *
 * @param fn - The function.
 * @returns The thrown value.
 */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return 'no error';
}

/**
 * Reads a fixture changelog.
 *
 * @param name - The file name in `tests/fixtures/`.
 * @returns The changelog.
 */
async function fixture(name: string): Promise<string> {
  return readFile(new URL(`../tests/fixtures/${name}`, import.meta.url), 'utf8');
}

describe('getChangelogSection()', () => {
  it('returns a section with content', () => {
    expect(getChangelogSection('## 1.2.3\n\nnotes\n', '1.2.3')).toEqual({
      heading: '1.2.3',
      level: 2,
      version: '1.2.3',
      body: 'notes',
      line: 1,
    });
  });

  it('rejects a missing section', () => {
    const error = thrown(() => getChangelogSection('## 1.2.3\nnotes', '1.2.4'));

    expect(error).toBeInstanceOf(ChangelogSectionError);
    expect(error).toMatchObject({
      reason: 'missing',
      version: '1.2.4',
      lines: [],
      message: 'The changelog has no section for version 1.2.4.',
    });
  });

  it('names the heading level of a missing section', () => {
    expect(() => getChangelogSection('# 1.2.3\nnotes', 'v1.2.3', { headingLevel: 2 })).toThrow(
      'The changelog has no section for version v1.2.3 at heading level 2.',
    );
  });

  it('rejects an empty section', () => {
    const error = thrown(() => getChangelogSection('# name\n\n## 1.2.3\n\n## 1.2.2\nnotes', '1.2.3'));

    expect(error).toBeInstanceOf(ChangelogSectionError);
    expect(error).toMatchObject({
      reason: 'empty',
      version: '1.2.3',
      lines: [3],
      message: 'The section for version 1.2.3 (line 3) is empty.',
    });
  });

  it('passes on other errors', () => {
    expect(thrown(() => getChangelogSection('## 1.2.3\na\n## 1.2.3\nb', '1.2.3'))).toMatchObject({
      reason: 'duplicate',
    });
  });

  describe('changelogs of this repository', () => {
    it('reads a section with nested lists', async () => {
      const section = getChangelogSection(await fixture('yaml-config.md'), '1.0.1');

      expect(section).toMatchObject({ heading: '1.0.1', level: 2, line: 19 });
      expect(section.body).toBe(
        [
          '### Patch Changes',
          '',
          '- 3dc19d7: Publish from CI with npm trusted publishing.',
          '',
          '  - This release is the first one published by the release workflow, with',
          '    provenance, instead of by hand; the package itself is unchanged.',
        ].join('\n'),
      );
    });

    it('reads every version of a changelog', async () => {
      const changelog = await fixture('package-json.md');
      const versions = [...changelog.matchAll(/^## (?<version>.+)$/gmu)].map(match => match.groups?.version ?? '');

      expect(versions.length).toBeGreaterThan(5);
      for (const version of versions) {
        const { body } = getChangelogSection(changelog, version);

        expect(body).not.toMatch(/^## /mu);
        expect(changelog).toContain(body);
      }
    });
  });
});
