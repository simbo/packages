# Is Git Repository Root

📦
[**`@simbo/is-git-repository-root`**](https://npmjs.com/package/@simbo/is-git-repository-root)

> [!WARNING]
>
> **This package is deprecated and no longer maintained.** Use
> `isGitRepositoryRoot()` of
> [`@simbo/git-repository`](https://npmjs.com/package/@simbo/git-repository),
> which behaves the same and adds further repository queries.

A lightweight utility for checking whether a directory is the root of a Git
working tree, including linked worktrees and submodules.

It asks Git for the top-level directory with `git rev-parse --show-toplevel` and
compares it with the given directory after resolving symbolic links in both
paths.

## Migration

Import the function from `@simbo/git-repository` instead. The signature and the
behavior are the same:

```ts
// before
import { isGitRepositoryRoot } from '@simbo/is-git-repository-root';

// after
import { isGitRepositoryRoot } from '@simbo/git-repository';

const isRoot = await isGitRepositoryRoot();
```

```bash
npm rm @simbo/is-git-repository-root
npm i @simbo/git-repository
```

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git on the `PATH`.

## Installation

Install `@simbo/is-git-repository-root` from the npm registry:

```bash
npm i [-D] @simbo/is-git-repository-root
```

## Previous Usage

### Example

```ts
import { isGitRepositoryRoot } from '@simbo/is-git-repository-root';

if (await isGitRepositoryRoot()) {
  console.log('This is a Git repository root.');
}

if (await isGitRepositoryRoot('/path/to/dir')) {
  console.log('That directory is a Git repository root.');
}
```

### Behavior

| Directory                                       | Result               |
| ----------------------------------------------- | -------------------- |
| Root of a repository, worktree or submodule     | `true`               |
| Symbolic link to such a root                    | `true`               |
| Subdirectory of a working tree                  | `false`              |
| Bare repository or `.git` directory             | `false`              |
| Outside a repository, even with a `.git` folder | `false`              |
| Missing path or file                            | `false`              |
| Git cannot be started                           | rejects (`GitError`) |

The final release is
[`4.0.5`](https://github.com/simbo/packages/tree/@simbo/is-git-repository-root/v4.0.5/packages/is-git-repository-root).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
