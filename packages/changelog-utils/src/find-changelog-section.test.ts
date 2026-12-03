import { describe, expect, it } from 'vitest';

import { ChangelogSectionError } from './changelog-section-error.js';
import { findChangelogSection } from './find-changelog-section.js';

/**
 * Joins lines with LF.
 *
 * @param lines - The lines.
 * @returns The text.
 */
const md = (...lines: string[]): string => lines.join('\n');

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

describe('findChangelogSection()', () => {
  describe('formats', () => {
    it('reads a Changesets changelog', () => {
      const changelog = md(
        '# @scope/name',
        '',
        '## 1.2.3',
        '',
        '### Patch Changes',
        '',
        '- abc1234: Fix it.',
        '',
        '## 1.2.2',
        '',
        '- Older.',
      );

      expect(findChangelogSection(changelog, '1.2.3')).toEqual({
        heading: '1.2.3',
        level: 2,
        version: '1.2.3',
        body: md('### Patch Changes', '', '- abc1234: Fix it.'),
        line: 3,
      });
    });

    it('reads a Keep a Changelog file and drops the link reference definitions at its end', () => {
      const changelog = md(
        '# Changelog',
        '',
        '## [Unreleased]',
        '',
        '### Added',
        '',
        '- New thing by [@user].',
        '',
        '## [1.2.3] - 2026-01-01',
        '',
        '### Fixed',
        '',
        '- Fix.',
        '',
        '[unreleased]: https://example.com/compare/v1.2.3...HEAD',
        '[1.2.3]: https://example.com/releases/tag/v1.2.3',
        '[@user]: https://example.com/user',
        '',
      );

      expect(findChangelogSection(changelog, 'unreleased')).toMatchObject({
        heading: '[Unreleased]',
        version: 'Unreleased',
        body: md('### Added', '', '- New thing by [@user].'),
      });
      expect(findChangelogSection(changelog, '1.2.3')).toMatchObject({
        heading: '[1.2.3] - 2026-01-01',
        version: '1.2.3',
        body: md('### Fixed', '', '- Fix.'),
        line: 9,
      });
    });

    it('reads release-please and git-cliff headings with links', () => {
      const changelog = md(
        '## [17.11.2](https://example.com/compare/v17.11.1...v17.11.2) (2026-08-24)',
        '### Bug Fixes',
        '* fix',
        '## [2.14.2](https://example.com) - 2026-09-18',
        '### 🐛 Bug Fixes',
        '- other',
      );

      expect(findChangelogSection(changelog, '17.11.2')?.body).toBe(md('### Bug Fixes', '* fix'));
      expect(findChangelogSection(changelog, '2.14.2')?.body).toBe(md('### 🐛 Bug Fixes', '- other'));
    });

    it('ends a standard-version section at a patch version at a lower level', () => {
      const changelog = md(
        '## [9.4.0](https://example.com) (2021-12-31)',
        '',
        '### Features',
        '',
        '* feature',
        '',
        '### [9.3.2](https://example.com) (2021-10-17)',
        '',
        '### Bug Fixes',
        '',
        '* fix',
        '',
        '## [9.3.0](https://example.com) (2021-09-01)',
        '',
        '* older',
      );

      expect(findChangelogSection(changelog, '9.4.0')?.body).toBe(md('### Features', '', '* feature'));
      expect(findChangelogSection(changelog, '9.3.2')).toMatchObject({
        level: 3,
        body: md('### Bug Fixes', '', '* fix'),
      });
    });

    it('reads consecutive patch versions of conventional-changelog', () => {
      const changelog = md(
        '## [1.0.3](https://example.com) (2026-03-01)',
        '### Bug Fixes',
        '* third',
        '## [1.0.2](https://example.com) (2026-02-01)',
        '### Bug Fixes',
        '* second',
        '## [1.0.1](https://example.com) (2026-01-15)',
        '### Bug Fixes',
        '* first',
        '# [1.0.0](https://example.com) (2026-01-01)',
        '### Features',
        '* feature',
      );

      expect(findChangelogSection(changelog, '1.0.2')?.body).toBe(md('### Bug Fixes', '* second'));
      expect(findChangelogSection(changelog, '1.0.0')?.body).toBe(md('### Features', '* feature'));
    });

    it('reads the oldest patch version of standard-version below a newer minor version', () => {
      const changelog = md(
        '## [2.0.0](https://example.com)',
        '',
        '### Features',
        '',
        '* feature',
        '',
        '### [1.0.1](https://example.com)',
        '',
        '### Bug Fixes',
        '',
        '* last',
      );

      expect(findChangelogSection(changelog, '1.0.1')?.body).toBe(md('### Bug Fixes', '', '* last'));
      expect(findChangelogSection(changelog, '2.0.0')?.body).toBe(md('### Features', '', '* feature'));
    });

    it('does not read a prerelease with an unexpected character as the release', () => {
      const changelog = md('## 1.2.3-rc.1!', '- rc', '## 1.2.3', '- release');

      expect(findChangelogSection(changelog, '1.2.3')).toMatchObject({ line: 3, body: '- release' });
    });

    it('ends a section at a heading of its level before an older major version at a lower level', () => {
      const changelog = md('## 2.0.0', '- change', '## Notes', '- notes', '# 1.0.0', '- old');

      expect(findChangelogSection(changelog, '2.0.0')?.body).toBe('- change');
    });

    it.each([
      ['## v1.2.3', 'v1.2.3'],
      ['## 1.2.3 (2026-01-01)', '1.2.3'],
      ['## Version 1.2.3', '1.2.3'],
      ['## Release v1.2.3', 'v1.2.3'],
      ['## release 1.2.3 – notes', '1.2.3'],
      ['## [v1.2.3]', 'v1.2.3'],
      ['## 1.2.3: the name', '1.2.3'],
      ['## 1.2.3 ##', '1.2.3'],
      ['   ## 1.2.3', '1.2.3'],
    ])('recognizes %j', (heading, version) => {
      expect(findChangelogSection(md(heading, 'body'), '1.2.3')).toMatchObject({ version, body: 'body' });
    });

    it.each([1, 2, 3] as const)('reads version headings at level %i', level => {
      const marks = '#'.repeat(level);
      const changelog = md(`${marks} 1.2.4`, 'new', `${marks} 1.2.3`, 'old');

      expect(findChangelogSection(changelog, '1.2.3')).toMatchObject({ level, body: 'old' });
      expect(findChangelogSection(changelog, '1.2.4')).toMatchObject({ level, body: 'new' });
    });

    it.each(['## 1.2.3abc', '    ## 1.2.3', '##1.2.3', '## Notes on 1.2.3', '## @scope/name@1.2.3'])(
      'does not recognize %j',
      heading => {
        expect(findChangelogSection(md(heading, 'body'), '1.2.3')).toBeUndefined();
      },
    );
  });

  describe('matching', () => {
    const changelog = md(
      '## 1.2.3-rc.1',
      'rc',
      '## 1.2.30',
      'thirty',
      '## 11.2.3',
      'eleven',
      '## 1.2.3+build.5',
      'build',
      '## 1.2.3',
      'exact',
    );

    it.each(['1.2.3', 'v1.2.3'])('matches %s exactly', version => {
      expect(findChangelogSection(changelog, version)?.body).toBe('exact');
    });

    it('matches prereleases and build metadata as given', () => {
      expect(findChangelogSection(changelog, '1.2.3-rc.1')?.body).toBe('rc');
      expect(findChangelogSection(changelog, '1.2.3+build.5')?.body).toBe('build');
    });

    it('matches a written v', () => {
      expect(findChangelogSection(md('## v2.0.0', 'x'), '2.0.0')?.body).toBe('x');
    });

    it('matches loose versions', () => {
      expect(findChangelogSection(md('## 2026.11', 'x'), '2026.11')?.body).toBe('x');
    });

    it('returns undefined without a section', () => {
      expect(findChangelogSection(changelog, '1.2.4')).toBeUndefined();
    });

    it('accepts only the given heading level', () => {
      const leveled = md('# 1.2.3', 'one', '## 1.2.3', 'two');

      expect(findChangelogSection(leveled, '1.2.3', { headingLevel: 2 })?.body).toBe('two');
      expect(findChangelogSection(leveled, '1.2.3', { headingLevel: 1 })?.body).toBe('one');
      expect(findChangelogSection(leveled, '1.2.3', { headingLevel: 3 })).toBeUndefined();
    });
  });

  describe('section end', () => {
    it('keeps sub-headings and ends at a heading of the same level', () => {
      expect(
        findChangelogSection(md('## 1.2.3', '### Sub', 'a', '#### Deep', 'b', '## Other', 'c'), '1.2.3')?.body,
      ).toBe(md('### Sub', 'a', '#### Deep', 'b'));
    });

    it('ends at a heading of a higher level', () => {
      expect(findChangelogSection(md('## 1.2.3', 'a', '# Next', 'b'), '1.2.3')?.body).toBe('a');
    });

    it('runs to the end of the changelog', () => {
      expect(findChangelogSection(md('## 1.2.3', 'a', '', 'b', ''), '1.2.3')?.body).toBe(md('a', '', 'b'));
    });

    it('keeps link reference definitions before the end of the changelog', () => {
      expect(findChangelogSection(md('## 1.2.3', '[a]: https://a', '## 1.2.2', 'x'), '1.2.3')?.body).toBe(
        '[a]: https://a',
      );
    });
  });

  describe('fenced code blocks', () => {
    it.each([
      ['backticks', '```md', '```'],
      ['tildes', '~~~', '~~~'],
      ['longer fences', '````', '````'],
    ])('ignores headings inside %s', (_, open, close) => {
      const changelog = md('## 1.2.3', open, '## 1.2.2', '# Title', close, 'after', '## 1.2.2', 'old');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md(open, '## 1.2.2', '# Title', close, 'after'));
      expect(findChangelogSection(changelog, '1.2.2')?.line).toBe(7);
    });

    it('does not close a fence with a shorter or other fence', () => {
      const changelog = md('## 1.2.3', '````', '```', '~~~~', '## 1.2.2', '````', 'after');

      expect(findChangelogSection(changelog, '1.2.2')).toBeUndefined();
    });

    it('treats an unclosed fence as running to the end', () => {
      const changelog = md('## 1.2.3', '```', '## 1.2.2', '[a]: https://a', '');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('```', '## 1.2.2', '[a]: https://a'));
    });

    it('does not open a backtick fence whose info string has a backtick', () => {
      const changelog = md('## 1.2.3', '``` a`b', '## 1.2.2', 'x');

      expect(findChangelogSection(changelog, '1.2.2')?.body).toBe('x');
    });
  });

  describe('HTML comments', () => {
    it('ignores headings in a single line comment', () => {
      const changelog = md('## 1.2.3', '<!-- ## 1.2.2 -->', '## 1.2.2', 'old');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe('<!-- ## 1.2.2 -->');
      expect(findChangelogSection(changelog, '1.2.2')?.line).toBe(3);
    });

    it.each([0, 1, 2, 3].map(count => ' '.repeat(count)))(
      'ignores headings in a multi-line comment indented by %j',
      indent => {
        const changelog = md('## 1.2.3', `${indent}<!--`, '## 1.2.2', '# Title', '-->', 'after', '## 1.2.2', 'old');

        expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(
          md(`${indent}<!--`, '## 1.2.2', '# Title', '-->', 'after'),
        );
        expect(findChangelogSection(changelog, '1.2.2')?.line).toBe(7);
      },
    );

    it('closes a comment at the first line containing -->', () => {
      const changelog = md('## 1.2.3', '<!-- a', 'b --> c', '## 1.2.2', 'old');

      expect(findChangelogSection(changelog, '1.2.2')?.body).toBe('old');
    });

    it('does not close a comment with --!>, as in CommonMark', () => {
      const changelog = md('## 1.2.3', '<!--', '--!>', '## 1.2.2', '-->', '## 1.2.1', 'old');

      expect(findChangelogSection(changelog, '1.2.2')).toBeUndefined();
      expect(findChangelogSection(changelog, '1.2.1')?.body).toBe('old');
    });

    it('does not open a comment indented by four spaces', () => {
      const changelog = md('## 1.2.3', '    <!--', '## 1.2.2', '-->');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe('    <!--');
      expect(findChangelogSection(changelog, '1.2.2')?.body).toBe('-->');
    });

    it('treats an unclosed comment as running to the end', () => {
      const changelog = md('## 1.2.3', '<!--', '## 1.2.2', '[a]: https://a', '');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('<!--', '## 1.2.2', '[a]: https://a'));
      expect(findChangelogSection(changelog, '1.2.2')).toBeUndefined();
    });

    it('does not open a comment in a fenced code block', () => {
      const changelog = md('## 1.2.3', '```', '<!--', '```', '## 1.2.2', 'old', '-->');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('```', '<!--', '```'));
      expect(findChangelogSection(changelog, '1.2.2')?.body).toBe(md('old', '-->'));
    });

    it('does not open a fenced code block in a comment', () => {
      const changelog = md('## 1.2.3', '<!--', '```', '-->', '## 1.2.2', 'old', '```');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('<!--', '```', '-->'));
      expect(findChangelogSection(changelog, '1.2.2')?.body).toBe(md('old', '```'));
    });

    it('finds a version next to a commented out section of the same version', () => {
      const changelog = md('<!--', '## 1.2.3', '- Draft', '-->', '', '## 1.2.3', '- Real', '', '## 1.2.2', 'old');

      expect(findChangelogSection(changelog, '1.2.3')).toMatchObject({ line: 6, body: '- Real' });
    });

    it('keeps comments in the body', () => {
      const changelog = md('## 1.2.3', '', '<!-- note -->', '- a', '<!--', '- b', '-->', '', '## 1.2.2');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('<!-- note -->', '- a', '<!--', '- b', '-->'));
    });

    it('counts a section of only comments as not empty', () => {
      expect(findChangelogSection(md('## 1.2.3', '<!-- nothing yet -->', '## 1.2.2'), '1.2.3')?.body).toBe(
        '<!-- nothing yet -->',
      );
    });
  });

  describe('body', () => {
    it('removes blank lines at both ends and keeps inner ones and indentation', () => {
      const changelog = md('## 1.2.3', '', '  \t', '- a  ', '', '', '  - b', ' ', '', '## 1.2.2');

      expect(findChangelogSection(changelog, '1.2.3')?.body).toBe(md('- a  ', '', '', '  - b'));
    });

    it('normalizes CRLF and CR and removes a BOM', () => {
      expect(findChangelogSection('\u{FEFF}## 1.2.3\r\na\r\n\r\nb\rc\r\n', '1.2.3')).toMatchObject({
        body: md('a', '', 'b', 'c'),
        line: 1,
      });
    });

    it('returns an empty body for an empty section', () => {
      expect(findChangelogSection(md('## 1.2.3', '', '## 1.2.2', 'x'), '1.2.3')?.body).toBe('');
    });

    it('returns an empty body for a section of link reference definitions at the end', () => {
      expect(findChangelogSection(md('## 1.2.3', '', '[a]: https://a'), '1.2.3')?.body).toBe('');
    });
  });

  describe('errors', () => {
    it('rejects several sections with their lines', () => {
      const error = thrown(() => findChangelogSection(md('## 1.2.3', 'a', '## v1.2.3', 'b'), '1.2.3'));

      expect(error).toBeInstanceOf(ChangelogSectionError);
      expect(error).toMatchObject({
        reason: 'duplicate',
        version: '1.2.3',
        lines: [1, 3],
        message: 'The changelog has several sections for version 1.2.3 (lines 1, 3).',
      });
    });

    it.each(['', 'x y', '-1', '1.2.3\n'])('rejects the version %j', version => {
      const error = thrown(() => findChangelogSection('## 1.2.3', version));

      expect(error).toBeInstanceOf(ChangelogSectionError);
      expect(error).toMatchObject({ reason: 'invalid-version', version, lines: [] });
    });
  });
});
