# Git Constants

📦 [**`@simbo/git-constants`**](https://npmjs.com/package/@simbo/git-constants)

> [!WARNING]
>
> **This package is deprecated and no longer maintained.** Use
> [`@simbo/git-refs`](https://npmjs.com/package/@simbo/git-refs) for
> `GIT_REFS_PREFIX`, `GIT_REFS_HEADS_PREFIX`, `GIT_REFS_TAGS_PREFIX`,
> `GIT_REFS_REMOTES_PREFIX`, and `GIT_REFS_PULL_PREFIX`, and inline the other
> values.

A small collection of Git-related constants that can be reused across Node.js
and TypeScript projects.

## Migration

`@simbo/git-refs` exports the ref prefixes, all but one under the same name, and
validates and parses ref names:

| `@simbo/git-constants`    | `@simbo/git-refs`         | Value             |
| ------------------------- | ------------------------- | ----------------- |
| `GIT_REFS_PREFIX`         | `GIT_REFS_PREFIX`         | `'refs/'`         |
| `GIT_REFS_HEADS_PREFIX`   | `GIT_REFS_HEADS_PREFIX`   | `'refs/heads/'`   |
| `GIT_REFS_TAGS_PREFIX`    | `GIT_REFS_TAGS_PREFIX`    | `'refs/tags/'`    |
| `GIT_REFS_REMOTES_PREFIX` | `GIT_REFS_REMOTES_PREFIX` | `'refs/remotes/'` |
| `GIT_REFS_PULLS_PREFIX`   | `GIT_REFS_PULL_PREFIX`    | `'refs/pull/'`    |

`GIT_REFS_PULLS_PREFIX` in this package is wrong: GitHub stores pull requests
under `refs/pull/`, not `refs/pulls/`. `GIT_REFS_PULL_PREFIX` has the correct
value.

The other constants get no replacement:

- `GIT_REFS_PULLS_SUFFIX`: use `'/merge'` directly. `parseRef()` of
  `@simbo/git-refs` keeps the suffix in the name:
  `parseRef('refs/pull/123/merge')` returns
  `{ type: 'pull', name: '123/merge' }`.
- `GIT_DEFAULT_BRANCH`: Git configures the default branch per repository. Read
  it from the repository, for example with
  `git symbolic-ref refs/remotes/origin/HEAD`, instead of assuming `main`.
- `GIT_FOLDER` and `GIT_SHA_SHORT_LENGTH`: use the values `'.git'` and `7`
  directly.

```ts
// before
import {
  GIT_FOLDER,
  GIT_REFS_PULLS_PREFIX,
  GIT_REFS_TAGS_PREFIX,
} from '@simbo/git-constants';

const tagRef = `${GIT_REFS_TAGS_PREFIX}v1.2.3`;
const pullRef = `${GIT_REFS_PULLS_PREFIX}123/merge`; // wrong: refs/pulls/
const gitPath = join(root, GIT_FOLDER);

// after
import { GIT_REFS_PULL_PREFIX, GIT_REFS_TAGS_PREFIX } from '@simbo/git-refs';

const tagRef = `${GIT_REFS_TAGS_PREFIX}v1.2.3`;
const pullRef = `${GIT_REFS_PULL_PREFIX}123/merge`;
const gitPath = join(root, '.git');
```

```bash
npm rm @simbo/git-constants
npm i @simbo/git-refs
```

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Previous Usage

```ts
import {
  GIT_DEFAULT_BRANCH,
  GIT_FOLDER,
  GIT_REFS_PREFIX,
  GIT_REFS_HEADS_PREFIX,
  GIT_SHA_SHORT_LENGTH,
} from '@simbo/git-constants';

console.log(GIT_DEFAULT_BRANCH); // "main"
console.log(GIT_FOLDER); // ".git"
console.log(GIT_REFS_PREFIX); // "refs/"
console.log(GIT_REFS_HEADS_PREFIX); // "refs/heads/"
console.log(GIT_SHA_SHORT_LENGTH); // 7
```

The final release is
[`3.1.1`](https://github.com/simbo/packages/tree/@simbo/git-constants/v3.1.1/packages/git-constants).

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2025/)
