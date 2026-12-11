# @simbo/github-actions-report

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
