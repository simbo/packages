# GitHub Actions Utils

📦
[**`@simbo/github-actions-utils`**](https://npmjs.com/package/@simbo/github-actions-utils)

Run a GitHub Action, parse its inputs strictly, keep paths inside the workspace
and the temporary directory of the runner, and read the event payload and the
range of commits of the workflow run.

Built on `@actions/core`, for JavaScript and TypeScript actions.

## Features

- `runAction()` runs the main function of an action and fails the action with
  the message of the error and all its causes

- `parseBoolean()` accepts only the boolean values of the YAML 1.2 core schema,
  like `core.getBooleanInput`, and falls back to a default for an empty input

- `parseOption()` accepts only one of the given options, case-insensitive, and
  returns it as listed, with a typed result

- `parseRepository()` splits an `owner/repo` input and falls back to the
  repository the workflow runs in

- `parseList()` reads a multi-line input as a list, one trimmed value per line

- Errors name the input, the value, and what is expected

- `resolveInRunnerDirectory()` and `assertInRunnerDirectory()` resolve a path
  and check that it is inside the workspace or the temporary directory of the
  runner, with symbolic links resolved

- `readEventPayload()` reads the event payload of the workflow run without
  `@actions/github` and Octokit

- `readEventValue()` and `readEventString()` read nested values of the payload,
  safely for any structure

- `getEventRange()` reads the range of commits that a pull request, merge group,
  or push event introduces, and `isCommitSha()` and `isZeroSha()` check the SHAs
  of a payload

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/github-actions-utils` from the npm registry:

```bash
npm i @simbo/github-actions-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-actions-utils/).

```ts
import { getInput, info } from '@actions/core';
import {
  parseBoolean,
  parseOption,
  parseRepository,
  runAction,
} from '@simbo/github-actions-utils';

await runAction(async () => {
  const token = getInput('token', { required: true });
  const { owner, repo } = parseRepository();
  const dryRun = parseBoolean('dry-run', false);
  const ifNoChanges = parseOption(
    'if-no-changes',
    ['error', 'warn', 'ignore'],
    'error',
  );

  info(`Running for ${owner}/${repo} (dry run: ${dryRun}).`);
  // …
});
```

### Running an Action

`runAction(main)` awaits `main`. If it throws or rejects, `runAction()` calls
`core.setFailed`, which logs an error annotation and sets `process.exitCode` to

1. The message is the message of the error, followed by one `Caused by:` line
   for each error in its `cause` chain. The stack trace is logged with
   `core.debug`, which is only visible in debug logs.

`runAction()` never rejects and does not end the process, so pending output and
handles complete as usual.

`runAction()` does not redact anything. The messages of the error and its
causes, and the stack trace, are logged as they are, and the errors of the
`parse*()` functions contain the input value. The runner masks registered
secrets in all log output, so register every secret that an action reads or
creates itself, such as an installation token, an exchanged token, a token from
a file or a non-secret input, or credentials in a URL, with `core.setSecret()`
before it can reach an error, a command, or a URL.

### Parsing Inputs

All parsers read the input with `core.getInput`, which ignores surrounding
whitespace. An empty input counts as not set.

| Function                                   | Empty input         | Accepted values                                      |
| ------------------------------------------ | ------------------- | ---------------------------------------------------- |
| `parseBoolean(name, defaultValue)`         | `defaultValue`      | `true`, `True`, `TRUE`, `false`, `False`, `FALSE`    |
| `parseOption(name, options, defaultValue)` | `defaultValue`      | one of `options`, in any case                        |
| `parseRepository(name = 'repository')`     | `GITHUB_REPOSITORY` | `owner/repo` with letters, digits, `_`, `.`, and `-` |
| `parseList(name)`                          | `[]`                | any lines; trimmed, empty lines dropped              |

`parseOption()` returns the option as listed in `options`. An exact match wins
over a match in a different case; a value that matches several options only in a
different case is invalid.

Invalid values throw an error that names the input:

```text
Invalid input "dry-run": "yes" (expected one of: true, True, TRUE, false, False, FALSE).
Invalid input "if-no-changes": "skip" (expected one of: error, warn, ignore; case-insensitive).
Invalid input "repository": "my-repo" (expected "owner/repo").
Input required: "repository" (GITHUB_REPOSITORY is not set either).
```

`parseList()` splits the input at `\n`, `\r\n`, and `\r`, trims each line, and
drops empty lines, also lines of only whitespace, unlike
`core.getMultilineInput`. It keeps duplicates and the order of the lines, and
never throws; check the values as needed:

```ts
import { parseList } from '@simbo/github-actions-utils';

// assets: |
//   dist/*.tgz
//   SHA256SUMS
const assetPatterns = parseList('assets'); // ['dist/*.tgz', 'SHA256SUMS']
```

### Keeping Paths Inside the Runner Directories

An action that reads or uploads files from a path input should not reach other
files of the runner, such as credentials in the home directory.
`resolveInRunnerDirectory(path)` resolves the symbolic links of an existing,
absolute path and returns it if it is inside the workspace from
`GITHUB_WORKSPACE` or the temporary directory from `RUNNER_TEMP`, and
`undefined` otherwise. A link in the workspace to a file outside of it is
outside as well, and the directories themselves are not inside.

Use the returned path for all further access, not the original one. Otherwise
the original path could be replaced by a link to another file after the check.

```ts
import { resolve } from 'node:path';

import { getInput } from '@actions/core';
import {
  assertInRunnerDirectory,
  resolveInRunnerDirectory,
} from '@simbo/github-actions-utils';

const workingDirectory = resolve(getInput('working-directory') || '.');

const asset = await resolveInRunnerDirectory(
  resolve(workingDirectory, 'a.tgz'),
);
if (asset === undefined) {
  throw new Error('Assets must be inside of the runner directories.');
}

const bodyFile = await assertInRunnerDirectory(
  resolve(workingDirectory, getInput('body-file')),
);
```

`assertInRunnerDirectory(path)` returns the resolved path as well and rejects a
path outside with an error that names it. Both functions reject a relative path,
so resolve it against the directory the action works in first, and a path that
cannot be resolved, such as a missing path, with the error of `realpath` as the
cause:

```text
Path is outside of the workspace and the temporary directory of the runner: /home/runner/.ssh/id_ed25519
Cannot resolve the path "dist/a.tgz" (expected an absolute path).
Cannot resolve the path "/home/runner/work/repo/repo/missing.tgz".
```

`findRunnerDirectories()` returns the directories with symbolic links resolved,
each once. A directory that does not exist is left out, and so is the temporary
directory if `RUNNER_TEMP` is not set. All three functions throw if
`GITHUB_WORKSPACE` is empty or not set, instead of falling back to the current
working directory, which may be any directory.

### Reading the Event Payload

`readEventPayload(env = process.env)` reads the file at `GITHUB_EVENT_PATH` and
parses it as JSON. It returns an empty object if `GITHUB_EVENT_PATH` is empty or
not set, such as outside of a workflow run. The name of the event is not part of
the payload; read it from `GITHUB_EVENT_NAME`.

`readEventValue(payload, ...path)` follows a path of object keys and array
indexes and returns the value, or `undefined` if the path leads through `null`,
a primitive, or a key that does not exist. It reads only own keys of objects and
only entries of arrays, so inherited properties such as `constructor` and array
properties such as `length` return `undefined`. A `__proto__` key in the JSON is
an own key and is read as a value, never as the prototype.
`readEventString(payload, ...path)` returns the value if it is a string, and an
empty string otherwise. Both accept any value, such as the entries of an array
in the payload:

```ts
import { env } from 'node:process';

import { info } from '@actions/core';
import {
  readEventPayload,
  readEventString,
  readEventValue,
} from '@simbo/github-actions-utils';

const payload = await readEventPayload();

if (env.GITHUB_EVENT_NAME === 'pull_request') {
  const baseRef = readEventString(payload, 'pull_request', 'base', 'ref');
  const labels = readEventValue(payload, 'pull_request', 'labels');
  const labelNames = Array.isArray(labels)
    ? labels.map(label => readEventString(label, 'name')).filter(Boolean)
    : [];
  info(`Pull request into ${baseRef} with labels: ${labelNames.join(', ')}.`);
}
```

The types of the payload are not checked beyond JSON. A file that cannot be
read, or does not contain a valid JSON object, throws an error that names the
path:

```text
Cannot read the event payload from "/home/runner/work/_temp/_github_workflow/event.json".
Invalid event payload in "/home/runner/work/_temp/_github_workflow/event.json" (expected a JSON object).
```

### Reading the Range of Commits

`getEventRange(name, payload)` reads the range of commits a workflow event
introduces:

| Event                                 | `base`                  | `head`                  | `ref`              |
| ------------------------------------- | ----------------------- | ----------------------- | ------------------ |
| `pull_request`, `pull_request_target` | `pull_request.base.sha` | `pull_request.head.sha` | `undefined`        |
| `merge_group`                         | `merge_group.base_sha`  | `merge_group.head_sha`  | `undefined`        |
| `push`                                | `before`, if not zero   | `after`                 | `ref`, if a string |

The range of a pull request ends at its head, not at the merge commit GitHub
creates for it. `base` is `undefined` if GitHub sends the zero SHA for it, such
as for the push of a new branch or tag. `getEventRange()` returns `undefined`
for other events, for a push that deletes a ref, whose `head` is the zero SHA,
and for a payload without full commit SHAs. It does not check whether the
commits exist;
[`@simbo/github-event-commits`](https://npmjs.com/package/@simbo/github-event-commits)
resolves the range in a Git repository.

```ts
import { env } from 'node:process';

import { info } from '@actions/core';
import { getEventRange, readEventPayload } from '@simbo/github-actions-utils';

const range = getEventRange(
  env.GITHUB_EVENT_NAME ?? '',
  await readEventPayload(),
);

if (range === undefined) {
  info('The event introduces no commits.');
} else if (range.base === undefined) {
  info(`New ref ${range.ref} at ${range.head}.`);
} else {
  info(`Commits ${range.base}..${range.head} of the ${range.event} event.`);
}
```

`isCommitSha(value)` checks for a full commit SHA as GitHub sends it, 40
lowercase hexadecimal characters, and `isZeroSha(value)` for the zero SHA that
stands for a commit that does not exist.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
