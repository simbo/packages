# Changelog Utilities

📦
[**`@simbo/changelog-utils`**](https://npmjs.com/package/@simbo/changelog-utils)

Utilities for Markdown changelogs, such as reading the section of one version as
release notes.

Made for release workflows that publish the changelog entry of a version, in the
formats of the common changelog generators, without a Markdown parser.

## Features

- Reads the section of a version or `Unreleased` from changelogs of
  [Changesets](https://github.com/changesets/changesets),
  [Keep a Changelog](https://keepachangelog.com/),
  [release-please](https://github.com/googleapis/release-please),
  [standard-version](https://github.com/conventional-changelog/standard-version),
  [git-cliff](https://git-cliff.org/) and plain headings like `## v1.2.3`

- Matches versions exactly: `1.2.3` matches neither `1.2.3-rc.1` nor `1.2.30`

- Ignores headings in fenced code blocks and HTML comments

- Returns the body as written, without the heading and surrounding blank lines

- Fails clearly on missing, empty, and duplicate sections

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/changelog-utils` from the npm registry:

```bash
npm i @simbo/changelog-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_changelog-utils/).

```ts
import { readFile } from 'node:fs/promises';

import {
  findChangelogSection,
  getChangelogSection,
} from '@simbo/changelog-utils';

const changelog = await readFile('CHANGELOG.md', 'utf8');

// fails if the section is missing or empty
const { body } = getChangelogSection(changelog, 'v1.2.3');

// undefined if the section is missing, an empty body if it is empty
const unreleased = findChangelogSection(changelog, 'Unreleased');
```

Both functions return the section as `{ heading, level, version, body, line }`:

| Property  | Description                                                     | Example                |
| --------- | --------------------------------------------------------------- | ---------------------- |
| `heading` | The heading text without `#`                                    | `[1.2.3] - 2026-01-01` |
| `level`   | The heading level                                               | `2`                    |
| `version` | The version as written, without brackets or a `Version ` prefix | `1.2.3`, `v1.2.3`      |
| `body`    | The content without the heading, with LF line endings           |                        |
| `line`    | The 1-based line number of the heading                          | `9`                    |

### Version Headings

A version heading is an ATX heading (`#` to `######`) whose text starts with the
version, optionally after `v`, `Version ` or `Release ` in any case, and
optionally as link text or link (`[1.2.3]`, `[1.2.3](url)`). The version is
followed by the end of the text or a separator: whitespace, `–`, `—`, `(` or
`:`. A hyphen right after the version belongs to it, so `1.2.3-rc.1!` is no
heading for `1.2.3`. Examples:

```md
## 1.2.3

## [1.2.3] - 2026-01-01

## [1.2.3](https://github.com/owner/repo/compare/v1.2.2...v1.2.3) (2026-01-01)

## v1.2.3

## Unreleased
```

The requested version is a version token, such as `1.2.3`, `1.2.3-rc.1` or
`2026.11`, or `Unreleased`. It matches exactly; a leading `v` of the requested
or the written version is ignored, and `Unreleased` matches in any case.

With the option `headingLevel` set to a number, only version headings of that
level count. The default `auto` accepts every level.

### Sections

A section ends at the next version heading of any level, at the next heading of
a higher level, at the next heading of the same level, or at the end of the
changelog. Headings of lower levels, such as `### Patch Changes`, stay inside.

A nested version heading continues over headings of its own level. This covers
patch releases of standard-version (`### [9.3.2]`) and conventional-changelog
(`## [1.0.1]`), whose sections have headings like `### Bug Fixes` at the level
of the patch heading. A version heading is nested if:

- the closest version heading of another level before it has a lower level, such
  as `## [9.4.0]` before `### [9.3.2]`; or
- the closest version heading of another level after it has a lower level and
  the same major and minor version, such as `## [9.3.0]` after `### [9.3.2]`.

Other version headings, such as `## 2.0.0` before `# 1.0.0`, end at the next
heading of their level.

The body is normalized: a byte order mark is removed, CRLF and CR become LF, and
blank lines at both ends are removed. Inner blank lines, indentation, and
trailing whitespace stay. At the end of the changelog, a block of link reference
definitions (`[1.2.3]: https://…`) is removed, since it belongs to the whole
file. Nothing else is changed; links are not rewritten.

Headings in fenced code blocks and HTML comments are content, not headings, and
do not end a section. Fenced code blocks use backticks or tildes, as in
CommonMark. HTML comments are HTML blocks as in CommonMark: they start at the
beginning of a line with up to three spaces of indentation and `<!--`, and end
with the first line that contains `-->`, which may be the same line. An unclosed
fence or comment runs to the end of the changelog. Whichever starts first wins:
`<!--` in a fenced code block is code, and a fence in a comment is part of the
comment. A commented out section therefore does not count:

```md
<!--
## 1.2.3
- Draft
-->
```

Comments in a section stay in its body, and a section with only comments is not
empty. Containers are not parsed, so fences and comments in list items or block
quotes, such as `- <!--`, are not recognized. Setext headings (underlined with
`===` or `---`) are not recognized either.

### Errors

Both functions throw a `ChangelogSectionError` with `reason`, the requested
`version`, and the line numbers in `lines`:

| Reason            | Thrown by                    | When                                         |
| ----------------- | ---------------------------- | -------------------------------------------- |
| `invalid-version` | both                         | The requested version is not a version       |
| `duplicate`       | both                         | More than one section matches, with `lines`  |
| `missing`         | `getChangelogSection()` only | No section matches                           |
| `empty`           | `getChangelogSection()` only | The section has no content, with its `lines` |

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
