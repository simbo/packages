# @simbo/changelog-utils

## 1.1.0

### Minor Changes

- 15f3da4: Ignore headings in HTML comments when finding a changelog section, as
  already done for fenced code blocks.

  - HTML comments follow CommonMark HTML blocks of type 2: they start with
    `<!--` after up to three spaces of indentation and end with the first line
    that contains `-->`; an unclosed comment runs to the end of the changelog.
  - A commented out version heading no longer counts as a section, so it neither
    returns wrong release notes nor causes a `duplicate` error.
  - `<!--` in a fenced code block is code, and a fence in a comment is part of
    the comment.
  - Comments in a section stay in its body; a section with only comments is not
    empty.

## 1.0.1

### Patch Changes

- 1ab56dc: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- 4e9a630: Add package `@simbo/changelog-utils` to read the section of one
  version from a Markdown changelog, for example as release notes.

  - Recognizes the version headings of Changesets, Keep a Changelog,
    release-please, standard-version, git-cliff and plain headings like
    `## v1.2.3`, at any level or at a given `headingLevel`, and `Unreleased`.
  - Patch versions nested below their minor version, as in standard-version and
    conventional-changelog, continue over headings of their own level.
  - Matches versions exactly and ignores a leading `v`; headings in fenced code
    blocks are ignored.
  - Returns the heading, level, version, line and body; the body has no heading,
    no blank lines at both ends, LF line endings, and no trailing link reference
    definitions of the file.
  - `findChangelogSection()` returns `undefined` for a missing section,
    `getChangelogSection()` throws; both throw a `ChangelogSectionError` for
    duplicate sections and invalid versions.
