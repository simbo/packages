# Git Refs

📦 [**`@simbo/git-refs`**](https://npmjs.com/package/@simbo/git-refs)

Validates Git ref names by the rules of `git check-ref-format`, splits refs such
as `refs/tags/v1.2.3` into their type and name, and provides the common ref
prefixes.

Made for tools that build or accept branch and tag names and want to reject what
Git would reject, before running Git.

## Features

- The rules of `git check-ref-format`, with the options `allowOneLevel` and
  `branch`, and the rules of `git tag` with `tag`, tested against Git itself

- A machine-readable `reason` and a readable message for every problem

- `parseRef()` for branches, tags, remote-tracking branches and the pull request
  refs of GitHub

- No dependencies, no Git at runtime

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

## Installation

Install `@simbo/git-refs` from the npm registry:

```bash
npm i @simbo/git-refs
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_git-refs/).

```ts
import {
  assertRefName,
  findRefNameProblem,
  GIT_REFS_TAGS_PREFIX,
  isValidRefName,
  parseRef,
} from '@simbo/git-refs';

isValidRefName('refs/tags/v1.2.3'); // true
isValidRefName('main', { branch: true }); // true
isValidRefName('v1.2.3', { tag: true }); // true
isValidRefName('HEAD', { allowOneLevel: true }); // true

findRefNameProblem(`${GIT_REFS_TAGS_PREFIX}v1..2`);
// { reason: 'double-dot', message: 'contains ".."' }

assertRefName('refs/heads/feature/'); // throws a GitRefNameError

parseRef('refs/pull/123/merge');
// { ref: 'refs/pull/123/merge', type: 'pull', name: '123/merge' }
```

### Ref Names

`findRefNameProblem()` returns the first problem or `undefined`;
`isValidRefName()` returns a boolean; `assertRefName()` throws a
`GitRefNameError` with `refName` and `reason`.

| Reason                  | Git does not allow                                               |
| ----------------------- | ---------------------------------------------------------------- |
| `empty`                 | an empty name                                                    |
| `at-sign`               | the name `@`                                                     |
| `forbidden-character`   | control characters, spaces, `~`, `^`, `:`, `?`, `*`, `[` and `\` |
| `double-dot`            | `..`                                                             |
| `at-brace`              | `@{`                                                             |
| `leading-slash`         | a leading `/`                                                    |
| `trailing-slash`        | a trailing `/`                                                   |
| `double-slash`          | `//`                                                             |
| `trailing-dot`          | a trailing `.`                                                   |
| `component-leading-dot` | a path component that starts with `.`                            |
| `component-lock-suffix` | a path component that ends with `.lock`                          |
| `one-level`             | a name without `/`, unless `allowOneLevel` is set                |
| `leading-dash`          | a branch or tag name that starts with `-` (`branch`, `tag`)      |
| `head`                  | the branch or tag name `HEAD` (`branch`, `tag`)                  |

The options follow `git check-ref-format`, and `tag` follows `git tag`:

- Without options, the name is a full ref name such as `refs/heads/main`, which
  must contain a `/`.
- `allowOneLevel`, like `--allow-onelevel`, also accepts names like `HEAD`.
- `branch`, like `--branch`, checks a short branch name such as `main` as
  `refs/heads/<name>`; it must neither start with `-` nor be `HEAD`. Unlike
  `git check-ref-format --branch`, it does not expand `@{-1}`.
- `tag` checks a short tag name such as `v1.2.3` as `refs/tags/<name>`, like
  `git tag` does; it must neither start with `-` nor be `HEAD`.
  `git check-ref-format` has no such option, and `tag` cannot be combined with
  `branch`. Older Git versions accept `HEAD` as a tag name.

### Refs

`parseRef()` splits a full ref into its `type` and the `name` below its prefix.
It returns `undefined` for anything that does not start with `refs/` or has no
name below its prefix, and does not validate the name.

| Type     | Prefix          | Constant                  | Example                    |
| -------- | --------------- | ------------------------- | -------------------------- |
| `branch` | `refs/heads/`   | `GIT_REFS_HEADS_PREFIX`   | `refs/heads/main`          |
| `tag`    | `refs/tags/`    | `GIT_REFS_TAGS_PREFIX`    | `refs/tags/v1.2.3`         |
| `remote` | `refs/remotes/` | `GIT_REFS_REMOTES_PREFIX` | `refs/remotes/origin/main` |
| `pull`   | `refs/pull/`    | `GIT_REFS_PULL_PREFIX`    | `refs/pull/123/merge`      |
| `other`  | `refs/`         | `GIT_REFS_PREFIX`         | `refs/notes/commits`       |

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
