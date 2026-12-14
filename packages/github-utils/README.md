# GitHub Utils

📦 [**`@simbo/github-utils`**](https://npmjs.com/package/@simbo/github-utils)

Pure helpers and types for the data formats of GitHub, such as event payloads,
commit SHAs and repository names, without dependencies and without I/O, for
GitHub Actions and other code that handles GitHub data.

The package holds only pure functions and types for GitHub data formats. It has
no runtime dependencies, and it reads neither environment variables nor files.
Helpers bound to the GitHub Actions runtime, such as inputs or reading the event
payload from `GITHUB_EVENT_PATH`, are in
[`@simbo/github-actions-utils`](https://npmjs.com/package/@simbo/github-actions-utils).

## Features

- `readEventValue()` and `readEventString()` read nested values of an event
  payload, safely for any structure

- `getEventRange()` reads the range of commits that a pull request, merge group,
  or push event introduces

- `isCommitSha()` and `isZeroSha()` check commit SHAs as GitHub sends them

- The type `Repository` addresses a repository as the REST API does, with
  `owner` and `repo`

- `parseGitHubRepository()`, `parseRemoteUrl()` and `formatGitHubRepository()`
  parse and format the identity of a repository, `GitHubRepository`, with host,
  owner and name

- No dependencies and no I/O; runs in Node.js and browsers

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/github-utils` from the npm registry:

```bash
npm i @simbo/github-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-utils/).

### Reading Values of the Event Payload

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
import { readEventString, readEventValue } from '@simbo/github-utils';

const baseRef = readEventString(payload, 'pull_request', 'base', 'ref');
const labels = readEventValue(payload, 'pull_request', 'labels');
const labelNames = Array.isArray(labels)
  ? labels.map(label => readEventString(label, 'name')).filter(Boolean)
  : [];
```

The types of the payload are not checked beyond JSON.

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
import { getEventRange } from '@simbo/github-utils';

const range = getEventRange(eventName, payload);

if (range === undefined) {
  console.log('The event introduces no commits.');
} else if (range.base === undefined) {
  console.log(`New ref ${range.ref} at ${range.head}.`);
} else {
  console.log(
    `Commits ${range.base}..${range.head} of the ${range.event} event.`,
  );
}
```

### Checking Commit SHAs

`isCommitSha(value)` checks for a full commit SHA as GitHub sends it, 40
lowercase hexadecimal characters, and `isZeroSha(value)` for the zero SHA that
stands for a commit that does not exist. The zero SHA counts as a commit SHA.
Only SHA-1 is supported: the 64-character SHAs of SHA-256 repositories are
rejected.

### Repository

`Repository` is `{ owner, repo }`, the shape of the request parameters of the
REST API, so it can be spread into a request:

```ts
import { createOctokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-utils';

const octokit = createOctokit(token);
const repository: Repository = { owner: 'simbo', repo: 'packages' };

await octokit.rest.git.getRef({ ...repository, ref: 'heads/main' });
```

For the identity of a repository including its host, use `GitHubRepository`.

### Repository Identity

A `GitHubRepository` has a `host`, an `owner` and a `name`. Owner, name and host
consist of letters, digits, `_`, `.` and `-`; the name must not be `.` or `..`.
The host is lowercase and may have a port, such as `ghe.example.com:8443` for a
GitHub Enterprise Server.

| Function                   | Input                                                                     | Host                                               |
| -------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------- |
| `parseGitHubRepository()`  | `[HOST/]OWNER/NAME`; surrounding whitespace is ignored                    | From the value, else `defaultHost`: `github.com`   |
| `parseRemoteUrl()`         | `https://`, `ssh://` or `git@host:` URLs with `OWNER/NAME[.git]`          | From the URL, without user; HTTP(S) keeps the port |
| `formatGitHubRepository()` | A repository; returns `HOST/OWNER/NAME`, or `OWNER/NAME` without the host | —                                                  |

`parseGitHubRepository()` throws a `GitHubRepositoryFormatError` with the parsed
`value` if the value is not `[HOST/]OWNER/NAME`. `parseRemoteUrl()` returns
`undefined` for anything else, such as local paths, `file:` URLs and URLs with
more path segments. Neither checks that the host is a GitHub host.

```ts
import {
  formatGitHubRepository,
  GitHubRepositoryFormatError,
  parseGitHubRepository,
} from '@simbo/github-utils';

try {
  const repository = parseGitHubRepository(value);
  console.log(formatGitHubRepository(repository, { includeHost: false }));
} catch (error) {
  if (error instanceof GitHubRepositoryFormatError) {
    // ask for another value
  }
}
```

Reading the repository from a Git remote or from the environment of a workflow
run is in
[`@simbo/github-repository`](https://npmjs.com/package/@simbo/github-repository).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
