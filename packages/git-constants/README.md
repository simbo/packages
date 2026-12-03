# Git Constants

📦 [**`@simbo/git-constants`**](https://npmjs.com/package/@simbo/git-constants)

> [!WARNING]
>
> **This package is deprecated and no longer maintained.** Use
> [`@simbo/git-refs`](https://npmjs.com/package/@simbo/git-refs) for the ref
> prefixes, and inline the other values.

A small collection of Git-related constants that can be reused across Node.js
and TypeScript projects.

## Migration

`@simbo/git-refs` provides the ref prefixes `refs/`, `refs/heads/`,
`refs/tags/`, `refs/remotes/`, and `refs/pull/`, and validates and parses ref
names. Note that `GIT_REFS_PULLS_PREFIX` in this package is wrong: GitHub stores
pull requests under `refs/pull/`, not `refs/pulls/`.

The other constants get no replacement:

- `GIT_DEFAULT_BRANCH`: Git configures the default branch per repository. Read
  it from the repository, for example with
  `git symbolic-ref refs/remotes/origin/HEAD`, instead of assuming `main`.
- `GIT_FOLDER`, `GIT_REFS_PULLS_SUFFIX`, and `GIT_SHA_SHORT_LENGTH`: use the
  values `'.git'`, `'/merge'`, and `7` directly.

```ts
// before
import { GIT_FOLDER, GIT_REFS_TAGS_PREFIX } from '@simbo/git-constants';

const tagRef = `${GIT_REFS_TAGS_PREFIX}v1.2.3`;
const gitPath = join(root, GIT_FOLDER);

// after
const tagRef = 'refs/tags/v1.2.3'; // or the prefix from @simbo/git-refs
const gitPath = join(root, '.git');
```

```bash
npm rm @simbo/git-constants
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
