# GitHub Event Commits

📦
[**`@simbo/github-event-commits`**](https://npmjs.com/package/@simbo/github-event-commits)

Resolve the commits a GitHub workflow event introduces in a Git repository: the
commits of a pull request, a merge group or a push, with fallbacks for new
branches, new tags and force pushes. For actions that check each new commit,
such as sign-offs, commit messages, changesets or secrets.

## Features

- `getEventCommits()` resolves the commits of an event from its name and payload

- `resolveEventCommits()` resolves a range that `getEventRange()` of
  [`@simbo/github-utils`](https://npmjs.com/package/@simbo/github-utils) read

- A new branch or tag, or a force push, selects the commits that no other
  remote-tracking branch contains, or the whole history if there is none

- The result is data: the kind of selection, the reason for a fallback, the
  selection with full SHAs, the number of commits, whether the clone is shallow,
  and arguments for `git log` or `git rev-list`

- A commit missing from the repository fails with its own reason and tells
  whether the clone is shallow, so the caller can ask for the full history

- No logs, warnings or annotations; the caller decides what to report

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git 2.30 or later.

## Installation

Install `@simbo/github-event-commits` from the npm registry:

```bash
npm i @simbo/github-event-commits
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-event-commits/).

The example reads the payload with
[`@simbo/github-actions-utils`](https://npmjs.com/package/@simbo/github-actions-utils)
and reports with `@actions/core`; install both next to this package to run it.

```ts
import { env } from 'node:process';

import { info, warning } from '@actions/core';
import { git } from '@simbo/git-exec';
import { readEventPayload } from '@simbo/github-actions-utils';
import { getEventCommits } from '@simbo/github-event-commits';

const commits = await getEventCommits(
  env.GITHUB_EVENT_NAME ?? '',
  await readEventPayload(),
);

if (commits === undefined) {
  info('The event introduces no commits.');
} else {
  if (commits.kind === 'history') {
    warning('No other remote branch to compare with; checking all commits.');
  }
  if (commits.shallow) {
    warning(
      'Shallow clone; commits before the fetched history are not checked.',
    );
  }
  const shas = await git(['rev-list', ...commits.revisionArguments]);
  info(`Checking ${commits.count} commits.`);
  // …
}
```

Check out the repository with its complete history, such as with
`fetch-depth: 0` of `actions/checkout`, so that the base of the event and the
other remote branches are there.

### Selecting the Commits

`resolveEventCommits(range, { cwd })` resolves the head and base of the range in
the repository at `cwd`, which defaults to the current directory:

| Situation                                          | `kind`    | `reason`     | Commits                                                     |
| -------------------------------------------------- | --------- | ------------ | ----------------------------------------------------------- |
| The base is in the repository                      | `range`   | `undefined`  | reachable from the head, but not from the base              |
| A new branch or tag, whose base is `undefined`     | `unseen`  | `new-ref`    | reachable from the head, but not from other remote branches |
| A push whose base is missing from a complete clone | `unseen`  | `force-push` | the same                                                    |
| No other remote branch than the pushed one         | `history` | as above     | all reachable from the head                                 |

For a pull request, the range ends at its head, not at the merge commit GitHub
creates for it. For `unseen`, the pushed branch does not count as other branch
on any remote, and `<remote>/HEAD` never does. A new tag compares with all
remote branches.

`getEventCommits(name, payload, { cwd })` reads the range with `getEventRange()`
first and resolves to `undefined` for events without one, such as
`workflow_dispatch` or the push of a deleted ref.

### The Result

| Field               | Description                                                                             |
| ------------------- | --------------------------------------------------------------------------------------- |
| `kind`              | `range`, `unseen` or `history`, as above.                                               |
| `reason`            | `new-ref` or `force-push` for `unseen` and `history`, otherwise `undefined`.            |
| `range`             | The range as passed in, with `event`, `base`, `head` and `ref`.                         |
| `selection`         | The `CommitSelection` of `@simbo/git-repository`, with full SHAs.                       |
| `revisionArguments` | Arguments for Git commands that walk the history, such as `git log` or `git rev-list`.  |
| `count`             | The number of selected commits; in a shallow clone, only the fetched ones.              |
| `shallow`           | Whether the repository is a shallow clone, whose selection ends at the fetched commits. |

`revisionArguments` end with `--end-of-options`, followed by the SHAs, so Git
never reads them as options. Append paths only after `--`. For `unseen`, they
start with `--not --remotes --not` for a new tag, or with
`--not --exclude=<remote>/HEAD... --exclude=<remote>/<branch>... --remotes --not`
for a branch, which leaves out the pushed branch and `<remote>/HEAD` of every
remote and lists the other remote branches when Git runs. Pass the selection to
`countCommits()` or `toRevisionArguments()` of `@simbo/git-repository` to build
other commands from it.

A caller can describe the commits from the result, such as
`changes abc1234..def5678 (3 commits)` for a range, and warn about the whole
history for `history`.

### Errors

A commit of the range that is not in the repository rejects with an
`EventCommitsError`:

| Property  | Description                                                                             |
| --------- | --------------------------------------------------------------------------------------- |
| `reason`  | `missing-head`, or `missing-base` unless the event is a push to a complete clone.       |
| `sha`     | The SHA of the missing commit.                                                          |
| `shallow` | Whether the repository is a shallow clone, which may lack the history.                  |
| `cause`   | The `GitRepositoryError` of `resolveCommit()`, with `unknown-ref` or `missing-history`. |

```text
The base commit 1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e of the pull_request event is not in the repository.
The head commit 5f6e7d8c9b0a1f2e3d4c5b6a7980f1e2d3c4b5a6 of the push event is not in the repository. The repository is a shallow clone; fetch the complete history, such as with "fetch-depth: 0".
```

A directory without a repository rejects with the `GitRepositoryError` of
`@simbo/git-repository` with the reason `no-repository`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
