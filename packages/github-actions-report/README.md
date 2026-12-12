# GitHub Actions Report

📦
[**`@simbo/github-actions-report`**](https://npmjs.com/package/@simbo/github-actions-report)

Write job summaries and annotations of JavaScript GitHub Actions: escaping,
status lines, table headers, short lists, file sizes, and annotations at files
that GitHub shows in the diff of a pull request.

Built on `summary`, `error`, and `warning` from `@actions/core`.

## Features

- `escapeHtml()` and `code()` turn plain text into safe HTML for the job summary

- `statusLine()` prefixes a result with ✅, ℹ️, ⚠️, or ❌, or with a custom icon
  such as 🧪

- `headerRow()` builds the header row of a table for `summary.addTable()`

- `truncateList()` shortens long lists, such as `a.ts, b.ts, and 3 more`

- `formatSize()` shows file sizes with binary units, such as `3.5 KiB`

- `annotate()` reports errors or warnings at their file and line, and names
  files outside of the workspace in the message instead

- `annotationPath()` returns the path of a file relative to the workspace, or
  `undefined` if it is outside

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. Meant for JavaScript actions, since it
writes with `@actions/core`.

## Installation

Install `@simbo/github-actions-report` from the npm registry:

```bash
npm i @simbo/github-actions-report
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-actions-report/).

```ts
import { realpath } from 'node:fs/promises';
import process from 'node:process';

import { summary } from '@actions/core';
import {
  annotate,
  code,
  escapeHtml,
  headerRow,
  statusLine,
  truncateList,
} from '@simbo/github-actions-report';

const problems = [
  { file: 'src/index.ts', line: 3, message: 'Missing export.' },
  { file: 'package.json', message: 'Missing license.' },
];
const files = problems.map(({ file }) => code(file));
const status = `<strong>${problems.length} problems found.</strong>`;

summary
  .addHeading('Package Check', 2)
  .addRaw(statusLine('failure', status), true)
  .addTable([
    headerRow('File', 'Problem'),
    ...problems.map(({ file, message }) => [code(file), escapeHtml(message)]),
  ])
  .addRaw(`<sub>Files: ${truncateList(files, 5)}</sub>`, true);
await summary.write();

const workspace = await realpath(process.env.GITHUB_WORKSPACE ?? '.');
annotate(problems, { workspace, failing: true, title: 'Package Check' });
```

### Escaping

`escapeHtml()`, `code()`, and `headerRow()` escape their text. `statusLine()`
takes HTML, also for a custom icon, and `truncateList()` joins its items as they
are, so escape plain text before passing it to them.

### File Sizes

`formatSize(bytes)` shows sizes below 1 KiB in bytes, such as `512 B`, and
larger sizes with one decimal place in `KiB`, `MiB`, `GiB`, or `TiB`, such as
`3.5 KiB` or `1.2 MiB`. It picks the largest unit that keeps the rounded value
below 1024, so one byte less than 1 MiB is `1.0 MiB`, not `1024.0 KiB`. A size
that is not a non-negative integer throws a `RangeError`.

```ts
import { summary } from '@actions/core';
import { code, formatSize, headerRow } from '@simbo/github-actions-report';

const assets = [{ name: 'app.tgz', size: 3584 }];

summary.addTable([
  headerRow('Asset', 'Size'),
  ...assets.map(({ name, size }) => [code(name), formatSize(size)]),
]);
```

### Annotations

`annotate()` reports every annotation as an error when `failing` is `true`, and
as a warning otherwise, with the given `title`. Relative files are resolved
against `rootDir`, which defaults to `workspace`.

GitHub shows an annotation at its file only with a path relative to the
workspace; `annotationPath()` returns it with forward slashes, also on Windows.
A file outside of the workspace gets no location; its absolute path and line are
appended to the message instead:

```text
Potential secret. (/home/runner/work/_temp/config.yml:12)
```

Paths are compared as they are, so pass `workspace` and `rootDir` with symbolic
links resolved, for example with `realpath()`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
