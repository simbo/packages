# GitHub Tags

📦 [**`@simbo/github-tags`**](https://npmjs.com/package/@simbo/github-tags)

Read, list, create and move Git tags of a GitHub repository through the REST
API, for JavaScript actions that tag releases without a checkout. Creating a tag
is idempotent, so a re-run completes the tags of an interrupted run instead of
failing.

Built on the Octokit client of
[`@simbo/github-actions-octokit`](https://npmjs.com/package/@simbo/github-actions-octokit);
the repository is a `Repository` of
[`@simbo/github-utils`](https://npmjs.com/package/@simbo/github-utils), such as
the result of `parseRepository()` of
[`@simbo/github-actions-utils`](https://npmjs.com/package/@simbo/github-actions-utils).

## Features

- `readTag()` resolves a tag to its commit, follows annotated tag objects, and
  returns whether the tag is annotated and its message, or `undefined` if the
  tag does not exist

- `listTagNames()` lists the tags with a prefix, across all pages

- `createTag()` creates a lightweight tag or, with a message, an annotated tag,
  and accepts an existing tag of the same kind on the same commit, also when
  another run creates it meanwhile

- `moveTag()` creates a tag or moves it with a forced update, such as a floating
  version tag like `v1`

- `GitHubTagError` with a `reason` for tags on another commit, of another kind,
  not allowed by a ruleset, or not pointing to a commit

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`. The token needs `contents: write` to
create or move tags, and `contents: read` to read them.

## Installation

Install `@simbo/github-tags` from the npm registry:

```bash
npm i @simbo/github-tags
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_github-tags/).

The example reads its inputs with `@actions/core` and
`@simbo/github-actions-utils`; install both next to this package to run it.

```ts
import { getInput } from '@actions/core';
import { createOctokit } from '@simbo/github-actions-octokit';
import { parseRepository } from '@simbo/github-actions-utils';
import { createTag, moveTag, readTag } from '@simbo/github-tags';

const octokit = createOctokit(getInput('token', { required: true }));
const repository = parseRepository();
const commit = 'f1d2d2f924e986ac86fdf7b36c94bcdf32beec15';

// creates the tag, or accepts it if it exists as requested
await createTag(octokit, repository, {
  tag: 'v1.2.3',
  commit,
  message: 'Release 1.2.3',
});

// moves the floating version tag to the same commit
const floating = await readTag(octokit, repository, 'v1');
if (floating?.commit !== commit) {
  await moveTag(octokit, repository, {
    tag: 'v1',
    commit,
    exists: floating !== undefined,
  });
}
```

### Tag Objects

A tag with a message is an annotated tag object with the identity of the token
as tagger. GitHub does not sign tag objects created through the API.

`readTag()` follows up to `MAX_TAG_DEPTH` (5) nested tag objects and returns the
message of the outermost one. `createTag()` compares the commit and the kind of
an existing tag, not its message.

### Errors

`createTag()` and `readTag()` reject with a `GitHubTagError` whose `reason` is:

| Reason         | Cause                                                                                  |
| -------------- | -------------------------------------------------------------------------------------- |
| `conflict`     | The tag exists on another commit, or as another kind of tag.                           |
| `not-allowed`  | Creating the reference fails with 422 and no tag exists, for example due to a ruleset. |
| `not-a-commit` | The tag points to another object than a commit, such as a tree.                        |

Other failures of the API reject with the error of Octokit; check them with
`hasStatus()` of `@simbo/github-actions-octokit`. `moveTag()` passes the error
of the API through, such as 422 when `exists` is `false` but the tag exists.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
