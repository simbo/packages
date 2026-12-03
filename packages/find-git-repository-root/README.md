# Find Git Repository Root

📦
[**`@simbo/find-git-repository-root`**](https://npmjs.com/package/@simbo/find-git-repository-root)

> [!WARNING]
>
> **This package is deprecated and no longer maintained.** Use
> `findGitRepositoryRoot()` of
> [`@simbo/git-repository`](https://npmjs.com/package/@simbo/git-repository),
> which behaves the same and adds further repository queries.

A lightweight utility for locating the **root directory of a Git working tree**,
including linked worktrees and submodules.

It asks Git for the top-level directory with `git rev-parse --show-toplevel`.

## Migration

Import the function from `@simbo/git-repository` instead. The signature and the
behavior are the same:

```ts
// before
import { findGitRepositoryRoot } from '@simbo/find-git-repository-root';

// after
import { findGitRepositoryRoot } from '@simbo/git-repository';

const root = await findGitRepositoryRoot();
```

```bash
npm rm @simbo/find-git-repository-root
npm i @simbo/git-repository
```

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git on the `PATH`.

## Installation

Install `@simbo/find-git-repository-root` from the npm registry:

```bash
npm i [-D] @simbo/find-git-repository-root
```

## Previous Usage

### Example

```ts
import { findGitRepositoryRoot } from '@simbo/find-git-repository-root';

// Default: start from current working directory
const root = await findGitRepositoryRoot();

// Or specify a starting directory
const rootFromPath = await findGitRepositoryRoot('/path/to/subdir');
```

### Behavior

| Directory                                       | Result                 |
| ----------------------------------------------- | ---------------------- |
| Inside a repository                             | root of the repository |
| Inside a linked worktree                        | root of the worktree   |
| Inside a submodule                              | root of the submodule  |
| Bare repository or `.git` directory             | `undefined`            |
| Outside a repository, even with a `.git` folder | `undefined`            |
| Missing path or file                            | `undefined`            |
| Git cannot be started                           | rejects (`GitError`)   |

The final release is
[`4.0.5`](https://github.com/simbo/packages/tree/@simbo/find-git-repository-root/v4.0.5/packages/find-git-repository-root).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
