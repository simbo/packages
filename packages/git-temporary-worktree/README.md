# Git Temporary Worktree

📦
[**`@simbo/git-temporary-worktree`**](https://npmjs.com/package/@simbo/git-temporary-worktree)

Run code against a **temporary detached Git worktree** of a ref, such as a
branch, a tag or `HEAD~1`, and remove the worktree afterwards, also if the code
throws. The checkout runs no hooks of the repository, no Git LFS filter and no
file system monitor, so it needs no network access, and it leaves the working
tree of the caller untouched.

## Features

- `withTemporaryWorktree()` checks out the commit of a ref into a detached
  worktree in the temporary directory and passes it to a callback

- The callback receives the directory in the worktree that matches `cwd`, and a
  function that maps worktree paths back to the working tree of `cwd`, with the
  symbolic links of `cwd` kept

- No hooks, such as `post-checkout`, no Git LFS filter and no file system
  monitor run; LFS files stay pointer files

- The worktree is always removed with `git worktree remove --force`; other
  worktree registrations of the repository are never pruned

- An error of the callback is rethrown unchanged, also if the cleanup fails

- The ref is resolved with `resolveCommit()` of `@simbo/git-repository`, so it
  is never read as an option and a ref missing from a shallow clone fails with
  its own reason

- Async and Promise-based API, fully typed with TypeScript

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git 2.30 or later on the `PATH`.

## Installation

Install `@simbo/git-temporary-worktree` from the npm registry:

```bash
npm i [-D] @simbo/git-temporary-worktree
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_git-temporary-worktree/).

```ts
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { withTemporaryWorktree } from '@simbo/git-temporary-worktree';

// Read a file as it is on `main`, relative to the current working directory
const config = await withTemporaryWorktree('main', async worktree =>
  readFile(join(worktree.cwd, 'config.json'), 'utf8'),
);

// Or start from another directory of the repository
const files = await withTemporaryWorktree(
  'v1.0.0',
  async worktree => {
    const names = await readdir(worktree.cwd);
    return names.map(name => worktree.toOriginalPath(join(worktree.cwd, name)));
  },
  { cwd: '/path/to/repository/packages/a' },
);
```

The worktree exists until the promise of the callback settles. Do not keep paths
in the worktree beyond that; map them with `toOriginalPath()` instead.

### The Worktree

| Field            | Description                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `commit`         | The full SHA of the checked-out commit.                                                          |
| `root`           | The absolute path of the root of the worktree.                                                   |
| `cwd`            | The directory in the worktree that matches `cwd`. It does not exist if the commit lacks it.      |
| `toOriginalPath` | Maps an absolute path in the worktree to the same path in the working tree of `cwd`, unresolved. |
| `env`            | The environment for commands in the worktree, without the Git variables of the caller.           |

`cwd` defaults to the current working directory. It must be in the working tree
of the repository or in a bare repository, not in a `.git` directory. From a
bare repository, `cwd` is always `root`, and `toOriginalPath()` maps `root` to
the repository directory; from a subdirectory of a bare repository, that
directory has its symbolic links resolved.

`toOriginalPath()` throws a `RangeError` for a relative path and for a path
outside the worktree.

### What Runs During the Checkout

The checkout overrides the configuration of the repository, so that its hooks
(`core.hooksPath`), the Git LFS filter (`filter.lfs.*`) and the file system
monitor (`core.fsmonitor`) do not run. Other filters that the configuration of
the repository defines for `.gitattributes`, such as `git-crypt`, still run,
since their names are not known in advance. Git commands that the callback runs
in the worktree use the configuration of the repository as usual.

### Git Hooks and Environment Variables

Git sets variables such as `GIT_DIR` and `GIT_INDEX_FILE` for hooks, which point
every Git command to the repository and the index of the hook. All Git commands
of this package run without the variables that `git rev-parse --local-env-vars`
lists, except the configuration of `git -c`, just like Git when it switches to a
submodule. So the repository is always the one of `cwd`, and the index of the
caller is never touched. `process.env` stays unchanged.

Commands that the callback runs in the worktree need the same, so it receives
`env`, a copy of `process.env` with these variables set to `undefined`. Pass it
to `@simbo/git-exec`, `execa` or `node:child_process`:

```ts
import { git } from '@simbo/git-exec';

const log = await withTemporaryWorktree('main', async worktree =>
  git(['log', '--oneline', '-5'], { cwd: worktree.root, env: worktree.env }),
);
```

A tool that always runs Git with `process.env` acts on the repository of the
hook instead.

### Cleanup

The worktree is registered in the repository while the callback runs, so it
appears in `git worktree list`. Afterwards, `git worktree remove --force` drops
it, and its temporary directory is deleted. The removal fails if the process is
killed, or if the callback initialized submodules in the worktree, which Git
refuses to remove. The stale registration then stays until the next
`git worktree prune` or `git gc`; this package never prunes, since that would
drop all stale registrations of the repository. A temporary directory that
cannot be deleted is left to the system.

### Errors

| Error                    | When                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GitRepositoryError`     | Of `@simbo/git-repository`, with the reason `unknown-ref` if the ref does not resolve to a commit, `missing-history` if it is missing in a shallow clone, or `no-repository`. |
| `TemporaryWorktreeError` | With the reason `outside-working-tree` if `cwd` is inside a `.git` directory, or `checkout-failed` if Git cannot create the worktree. `commit` holds the SHA.                 |
| `GitError`               | Of `@simbo/git-exec`, if Git cannot be started or is terminated.                                                                                                              |

For `checkout-failed`, the message ends with the reason Git reports, and `cause`
holds the `GitError` of `@simbo/git-exec`:

```text
Cannot create a temporary worktree of "main": fatal: could not create leading directories of '…'
```

The callback is not called if one of these errors occurs. An error of the
callback is rethrown as it is, so a `TemporaryWorktreeError` always comes from
creating the worktree.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
