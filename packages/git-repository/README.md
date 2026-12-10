# Git Repository

📦
[**`@simbo/git-repository`**](https://npmjs.com/package/@simbo/git-repository)

Query a Git repository: find and check the **root of a working tree**, resolve
refs to commits, find merge bases, detect shallow clones and read remote URLs.
Each query runs Git, so the results match what Git itself sees, including linked
worktrees and submodules.

## Features

- `findGitRepositoryRoot()` finds the root of the working tree that contains a
  directory, with symbolic links resolved

- `isGitRepositoryRoot()` checks whether a directory is the root of a working
  tree

- `resolveCommit()` resolves a ref, such as a branch, a tag or `HEAD~1`, to the
  full SHA of its commit

- `findMergeBase()` finds the merge base of a ref and `HEAD`

- `isShallowRepository()` checks whether a clone has an incomplete history

- A ref or merge base missing from a shallow clone fails with its own reason, so
  the caller can ask for the full history

- `getRemoteUrl()` reads the URL of a remote, by default `origin`

- Errors the caller can act on are a `GitRepositoryError` with a `reason`

- Async and Promise-based API, fully typed with TypeScript

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git on the `PATH`.

## Installation

Install `@simbo/git-repository` from the npm registry:

```bash
npm i [-D] @simbo/git-repository
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_git-repository/).

### Repository Root

```ts
import {
  findGitRepositoryRoot,
  isGitRepositoryRoot,
} from '@simbo/git-repository';

// Default: start from the current working directory
const root = await findGitRepositoryRoot();

// Or specify a starting directory
const rootFromPath = await findGitRepositoryRoot('/path/to/subdir');

if (await isGitRepositoryRoot('/path/to/dir')) {
  console.log('That directory is a Git repository root.');
}
```

Both functions take a directory and default to `process.cwd()`. They never
reject for a directory that is not inside a working tree:

| Directory                                       | `findGitRepositoryRoot()` | `isGitRepositoryRoot()` |
| ----------------------------------------------- | ------------------------- | ----------------------- |
| Root of a repository, worktree or submodule     | the root                  | `true`                  |
| Symbolic link to such a root                    | the canonical root        | `true`                  |
| Subdirectory of a working tree                  | the root                  | `false`                 |
| Bare repository or `.git` directory             | `undefined`               | `false`                 |
| Outside a repository, even with a `.git` folder | `undefined`               | `false`                 |
| Missing path or file                            | `undefined`               | `false`                 |
| Git cannot be started                           | rejects (`GitError`)      | rejects (`GitError`)    |

### Commits, Shallow Clones and Remotes

```ts
import {
  findMergeBase,
  getRemoteUrl,
  isShallowRepository,
  resolveCommit,
} from '@simbo/git-repository';

const sha = await resolveCommit('v1.0.0', { cwd: '/path/to/repo' });
const base = await findMergeBase('origin/main');

if (await isShallowRepository()) {
  console.log('Fetch the full history first.');
}

const url = await getRemoteUrl({ remote: 'upstream' });
```

The options take `cwd`, a directory inside the repository, which defaults to
`process.cwd()`. `findMergeBase()` also takes `head`, the ref to find the merge
base with, which defaults to `HEAD`. `getRemoteUrl()` also takes `remote`, which
defaults to `origin`.

`resolveCommit()` resolves annotated tags to their commit and never reads a ref
that starts with a dash as an option, so the SHA is safe to pass on to other Git
commands. `findMergeBase()` resolves both refs with `resolveCommit()` before it
runs `git merge-base`. `getRemoteUrl()` never reads a remote name that starts
with a dash as an option, and applies `url.<base>.insteadOf` rewrites from the
Git configuration.

### Errors

`resolveCommit()`, `findMergeBase()`, `isShallowRepository()` and
`getRemoteUrl()` reject with a `GitRepositoryError` whose `reason` tells what
went wrong. The failed Git command is its `cause`.

| `reason`          | Meaning                                                               |
| ----------------- | --------------------------------------------------------------------- |
| `no-repository`   | The directory is missing or Git cannot open a repository from it.     |
| `unknown-ref`     | The ref does not exist or does not point to a commit.                 |
| `no-merge-base`   | The refs have no history in common.                                   |
| `missing-history` | `unknown-ref` or `no-merge-base`, but in a shallow clone (see below). |
| `missing-remote`  | The remote does not exist.                                            |

In a shallow clone, a ref or a merge base may be missing only because the
history was not fetched. Git cannot tell this apart from a ref that does not
exist, so `resolveCommit()` and `findMergeBase()` check whether the clone is
shallow and then reject with `missing-history` instead. Fetch the full history,
for example with `fetch-depth: 0` for `actions/checkout`, or treat it like
`unknown-ref`.

Every function rejects with the `GitError` of
[`@simbo/git-exec`](https://npmjs.com/package/@simbo/git-exec) if Git cannot be
started, is terminated, or fails for another reason.

```ts
import { GitRepositoryError, resolveCommit } from '@simbo/git-repository';

try {
  await resolveCommit('main');
} catch (error) {
  if (
    error instanceof GitRepositoryError &&
    (error.reason === 'unknown-ref' || error.reason === 'missing-history')
  ) {
    console.error(error.message);
  } else {
    throw error;
  }
}
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
