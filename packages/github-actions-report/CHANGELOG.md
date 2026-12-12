# @simbo/github-actions-report

## 1.2.0

### Minor Changes

- 549af61: Add `formatSize()` to show file sizes with binary units, such as
  `3.5 KiB`.

  - Sizes below 1 KiB are shown in bytes, such as `512 B`; larger sizes with one
    decimal place in `KiB`, `MiB`, `GiB`, or `TiB`.
  - It picks the largest unit that keeps the rounded value below 1024, so one
    byte less than 1 MiB is `1.0 MiB`.
  - A size that is not a non-negative integer throws a `RangeError`.
  - The package description and keywords mention file sizes.

## 1.1.0

### Minor Changes

- ab0c2b1: Accept a custom icon in `statusLine()`.

  - `statusLine({ icon: '🧪' }, html)` prefixes the content with the given icon,
    for results that none of the statuses fits, such as a dry run.
  - The icon is not escaped, like the content; an empty icon is left out with
    its space.
  - Status lines with a status are unchanged.

## 1.0.1

### Patch Changes

- 91f78e4: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- b49ac80: Add package `@simbo/github-actions-report` to write job summaries and
  annotations of JavaScript GitHub Actions.

  - `escapeHtml()` escapes plain text for HTML, and `code()` wraps it in
    `<code>`.
  - `statusLine()` prefixes HTML with the icon of a status: `success`, `info`,
    `warning` or `failure`.
  - `headerRow()` builds the header row of a table for `summary.addTable()` of
    `@actions/core`, with escaped labels.
  - `truncateList()` shortens a list to a maximum number of items, such as
    `a.ts, b.ts, and 3 more`.
  - `annotate()` reports annotations as errors or warnings at their file and
    line; a file outside of the workspace is named in the message instead.
  - `annotationPath()` returns the path of a file relative to the workspace with
    forward slashes, also on Windows runners, or `undefined` if it is outside.
