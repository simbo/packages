# Git Temporary Worktree

📦
[**`@simbo/git-temporary-worktree`**](https://npmjs.com/package/@simbo/git-temporary-worktree)

Run code against a **temporary detached Git worktree** of a ref, such as a
branch, a tag or `HEAD~1`, and remove the worktree afterwards, also if the code
throws. The checkout runs no hooks of the repository and no Git LFS filter, so
it needs no network access, and it leaves the working tree of the caller
untouched.

## Features

- `withTemporaryWorktree()` checks out the commit of a ref into a detached
  worktree in the temporary directory and passes it to a callback

- The callback receives the directory in the worktree that matches `cwd`, and a
  function that maps worktree paths back to the working tree of `cwd`, with the
  symbolic links of `cwd` kept

- No hooks, such as `post-checkout`, and no Git LFS filter run; LFS files stay
  pointer files

- The worktree is always removed with `git worktree remove --force`; other
  worktree registrations of the repository are never pruned

- An error of the callback is rethrown unchanged

- The ref is resolved with `resolveCommit()` of `@simbo/git-repository`, so it
  is never read as an option and a ref missing from a shallow clone fails with
  its own reason

- Async and Promise-based API, fully typed with TypeScript

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git on the `PATH`.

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

`cwd` defaults to the current working directory. From a bare repository, `cwd`
and `root` are the same.

### Cleanup

The worktree is registered in the repository while the callback runs, so it
appears in `git worktree list`. Afterwards, `git worktree remove --force` drops
it, and its temporary directory is deleted. If the removal fails, for example
because the process is killed, the stale registration stays until the next
`git worktree prune` or `git gc`.

### Errors

| Error                    | When                                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GitRepositoryError`     | Of `@simbo/git-repository`, with the reason `unknown-ref` if the ref does not resolve to a commit, `missing-history` if it is missing in a shallow clone, or `no-repository`. |
| `TemporaryWorktreeError` | Git cannot create the worktree. `commit` holds the SHA, `cause` the `GitError` of `@simbo/git-exec`.                                                                          |
| `GitError`               | Of `@simbo/git-exec`, if Git cannot be started or is terminated.                                                                                                              |

The callback is not called if one of these errors occurs. An error of the
callback is rethrown as it is, so a `TemporaryWorktreeError` always means that
the checkout failed.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
