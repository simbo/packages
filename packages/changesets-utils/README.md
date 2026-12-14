# Changesets Utils

📦
[**`@simbo/changesets-utils`**](https://npmjs.com/package/@simbo/changesets-utils)

Read changesets, their release plan, and the packages that require changesets,
with the rules of [Changesets](https://github.com/changesets/changesets).

The functions compose the official `@changesets/*` libraries instead of
reimplementing their rules, and need neither the Changesets CLI nor network
access: only the files of the repository and its Git history. They suit GitHub
Actions, command line tools, and Git hooks.

## Features

- `readChangesetFiles()` reads the changeset files, optionally only those added
  or changed since a Git ref

- `getChangesetStatus()` checks all changesets, the configuration, and the pre
  mode state, and assembles the release plan, collecting every problem with its
  file instead of stopping at the first; it tells added changesets from modified
  ones

- `findConsumedChangesets()` finds changesets that were released already, so
  that a merge cannot bring them back and release them twice

- Both reading functions can read a commit instead of the working tree

- `getReleasePlan()` returns the packages that `changeset version` would release
  and the changeset files it would consume

- `getPackagesRequiringChangesets()` returns the changed packages that
  Changesets would version, with the files that make them count as changed

- A shallow clone without the merge base or a ref fails with a
  `MissingHistoryError` that names the missing history

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0` and Git 2.31 or later on the `PATH`;
`findConsumedChangesets()` uses `git log --diff-merges`, which Git 2.31 added.

The rules are those of the `@changesets/*` libraries that this package depends
on, the libraries of `@changesets/cli` 3. They read the configuration of
Changesets 3 (`@changesets/config` 4) and also accept the configurations of
Changesets 2 with the `$schema` of `@changesets/config` 3.

## Installation

Install `@simbo/changesets-utils` from the npm registry:

```bash
npm i @simbo/changesets-utils
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_changesets-utils/).

Every function takes `cwd`, a directory inside the repository. The root with
`.changeset/` is found from there, as the Changesets CLI does. Paths in the
results are relative to that root, with `/` as separator. The changeset status
and the release plan return the root as the absolute path `rootDir`, for example
to make their paths relative to another directory. All functions read the
working tree, not `HEAD`; run them right after the checkout, or pass `ref` to
`readChangesetFiles()` and `getChangesetStatus()`.

### Changeset Files

```ts
import { readChangesetFiles } from '@simbo/changesets-utils';

const files = await readChangesetFiles({ cwd: '/path/to/repo' });
// [{ id: 'brave-cats-dance', file: '.changeset/brave-cats-dance.md',
//    summary: 'Add a feature.', releases: [{ name: 'my-pkg', type: 'minor' }] }]

const added = await readChangesetFiles({ since: 'origin/main' });
```

`@changesets/read` decides what counts as a changeset: Markdown files in
`.changeset/` and `.changeset/pre/`, except dotfiles, `README.md` in any case,
`AGENTS.md`, `CLAUDE.md`, and `GEMINI.md`. With `since`, only changesets added
or changed since the merge base of `HEAD` and the ref count, which is what a
pull request adds. An invalid changeset makes the function throw.

### Changeset Status

```ts
import { getChangesetStatus } from '@simbo/changesets-utils';

const status = await getChangesetStatus({ since: 'origin/main' });

if (status.problems.length > 0) {
  for (const { file, message } of status.problems) console.error(file, message);
}
if (!status.releasing) {
  console.log('The changesets release nothing.');
}
```

| Field        | Content                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| `rootDir`    | The absolute path of the root with `.changeset/`; all paths are relative to it.                      |
| `files`      | The changeset files, also invalid ones; with `since`, only those added or changed.                   |
| `added`      | The part of `files` that is new: with `since`, missing at the merge base; otherwise all of `files`.  |
| `changed`    | The part of `files` that exists at the merge base and was modified; empty without `since`.           |
| `problems`   | Every problem as `{ file, message }`: changesets, `config.json`, and `pre.json`.                     |
| `releases`   | The packages to release: `name`, `dir`, `type`, `oldVersion`, `newVersion`, `private`, `changesets`. |
| `releasing`  | Whether at least one package would be released.                                                      |
| `pending`    | The changeset files that `changeset version` would consume; with `since`, only of those in `files`.  |
| `allPending` | The changeset files that `changeset version` would consume of all changesets, also with `since`.     |

The status follows `changeset status`:

- Problems cover all changesets, also those that `since` leaves out, because one
  broken file breaks the release. They are parse errors, such as an empty file,
  missing front matter, invalid YAML, or an unknown version type, and release
  plan errors, such as a changeset for a package that is not in the workspace or
  a mixed changeset of ignored and other packages.
- Releases, `releasing`, and `pending` cover the valid changesets, with `since`
  only those added or changed; `allPending` covers all valid changesets. Without
  a valid configuration, or if the valid changesets fail to plan together,
  nothing is planned.
- An empty changeset (`---` twice) is valid and releases nothing, but it is
  pending, because `changeset version` deletes it.
- Packages that `ignore` lists, and private packages unless
  `privatePackages.version` is set, are not released. Changesets that name them
  stay in `.changeset/` and are not pending.
- In pre mode, the changesets of earlier pre releases in `.changeset/pre/` are
  left out of the plan, as Changesets does.
- A `pre.json` of Changesets 2, with `changesets` and `initialVersions`, is read
  without changing any file. Changesets would move the changesets it lists to
  `.changeset/pre/` on every command; here they keep their paths, but count as
  changesets of earlier pre releases.

Use `pending` to tell whether a branch still has unreleased changesets: a
changeset of an ignored package is never consumed and would otherwise count as
unreleased forever.

Use `allPending` with `since` to get both views in one call: `pending` for the
changesets of a pull request and `allPending` for all unreleased changesets of
the branch, for example to compare them with the pending changesets of the base
branch. The changesets are read once. With `since`, the release plan of all
changesets is assembled first; a second plan, of the valid changesets since the
merge base, follows only if some valid changesets did not change.

Use `added` to require a new changeset: a pull request that only edits a
changeset of an earlier pull request lists it in `files`, but not in `added`.

### Status at a Commit

```ts
const base = await getChangesetStatus({ ref: 'origin/main' });
const head = await getChangesetStatus({ ref: 'HEAD', since: 'origin/main' });
```

With `ref`, `getChangesetStatus()` and `readChangesetFiles()` read the
changesets, the configuration, the pre mode state, and the packages as they are
at that commit, for example to check that the base branch has no unreleased
changesets. They check the whole commit out into a temporary detached Git
worktree and always remove it again. Hooks of the repository, the Git LFS
filter, and the file system monitor do not run, so LFS files stay pointer files
and no network access is needed. Uncommitted and untracked files do not count.
`since` then compares the merge base of `ref` and `since` with `ref`. All paths
stay relative to the root of `cwd`, and `rootDir` is that root, not the
temporary worktree.

With `ref`, the functions also work in Git hooks. Git sets variables such as
`GIT_INDEX_FILE`, and `GIT_DIR` in a linked worktree, that would point the
checkout and the comparison with `since` at the index of the commit in progress.
The Git commands of `ref` run without them; `process.env` stays untouched.

Without `ref`, and in `findConsumedChangesets()`, the Git commands inherit the
environment, as Git does: in a hook, they read the index of the commit in
progress. Git runs hooks in the root of the worktree, where an inherited
relative `GIT_DIR` resolves correctly; if you pass a subdirectory as `cwd` in a
hook, remove `GIT_DIR` from the environment first.

### Release Plan

```ts
import {
  getReleasePlan,
  InvalidChangesetsError,
} from '@simbo/changesets-utils';

try {
  const { releases, pending } = await getReleasePlan();
} catch (error) {
  if (error instanceof InvalidChangesetsError) {
    console.error(error.problems);
  }
  throw error;
}
```

`getReleasePlan()` plans all changesets like `getChangesetStatus()` without
`since` and returns `rootDir`, `releases`, and `pending`, but throws an
`InvalidChangesetsError` with all problems and `rootDir` if there are any.

### Consumed Changesets

```ts
import {
  findConsumedChangesets,
  getChangesetStatus,
} from '@simbo/changesets-utils';

const status = await getChangesetStatus({ since: 'origin/main' });
const consumed = await findConsumedChangesets({
  files: status.added,
  refs: ['origin/main', 'HEAD'],
});
// ['.changeset/brave-cats-dance.md']
```

`findConsumedChangesets()` returns the files of `files` that were consumed
already, in their order and format:

- A commit in the history of one of `refs` deleted a version of the file with
  the same contents as the file in the working tree of `cwd`, or at `ref` if
  given, as `changeset version` does
  (`git log --diff-filter=D --raw <ref> -- <file>`). The contents are compared
  as Git stores them: files of the working tree with `git hash-object` and the
  filters of their attributes, files at `ref` by their blobs at that commit.
  Merges do not hide the deletion, so a changeset that a stacked branch still
  held when its base was squash merged and released counts as consumed after the
  next merge. A merge that drops a file of one of its parents, such as in a
  conflict resolution, also counts.
- In pre mode, `.changeset/pre.json` at one of the refs lists its Changesets ID
  in `changesets`.

A new changeset that reuses the name of a released one, such as
`.changeset/update-dependencies.md`, does not count as long as its contents
differ; a released changeset that was added again with the same contents does.
Mind the limit of the exact match: a changeset whose text changed after its
release does not count either. A stacked branch that still holds an older text,
because a review changed the changeset of its base before the squash merge, can
release that changeset again; check such branches before merging. A file that is
missing from the working tree or `ref` only counts through pre mode.

Pass `ref` when the files come from `getChangesetStatus({ ref })`, so that the
files at that commit are compared instead of the working tree.

With `match: 'path'`, any deletion of the same path counts, whatever the
contents, and `ref` is only checked to exist. This also catches a changeset
whose text changed after its release, but every new changeset that reuses the
name of a released one counts as consumed too, so give changesets unique names,
such as `<package>-<topic>.md`. A file missing from the working tree counts as
well. Choose `contents`, the default, when names are reused, such as by
automated dependency updates, and `path` when an edited changeset must never be
released twice. Any other value throws a `TypeError`.

```ts
const consumed = await findConsumedChangesets({
  files: status.added,
  refs: ['origin/main'],
  match: 'path',
});
```

The check needs the full history of the refs: in a shallow clone, it misses
deletions in the commits that were not fetched. A ref that does not exist throws
an error, a `MissingHistoryError` in a shallow clone.

Pass `files` in the format of the status, such as `status.added`: relative to
the root, with `/` as separator and without `./`. Other spellings never match.

### Packages Requiring Changesets

```ts
import { getPackagesRequiringChangesets } from '@simbo/changesets-utils';

const packages = await getPackagesRequiringChangesets({ base: 'origin/main' });
// [{ name: 'my-pkg', dir: 'packages/my-pkg', files: ['packages/my-pkg/src/index.ts'] }]
```

The packages follow the rule of `changeset status`: the packages with changes
between the merge base of `HEAD` and `base` and the working tree that match
`changedFilePatterns`, without the packages that `ignore` or
`privatePackages.version` skip. Whether they really require a changeset, for
example for pull requests of bots, is up to the caller.

`changedFilePatterns` in `.changeset/config.json` is the only source of
exemptions:

- The default `["**"]` never matches dotfiles, so `.github/**` never counts.
- In a monorepo, root files belong to no package and never count.
- A single package repository excludes tooling paths with negations, such as
  `["**", "!**/*.test.ts", "!scripts/**"]`. The patterns apply in order, so a
  later positive pattern includes a path again. Every path that the patterns do
  not exclude counts, also `package.json` and lockfiles.

`files` lists the changed files of a package that match the patterns, so that a
check can name why a changeset is needed.

Like `changeset status`, files in directories whose names start with two dots,
such as `..config/`, never make a package count as changed. They still appear in
`files` of a package that counts as changed for other reasons. The default
`["**"]` never matches them anyway, as they are dotfiles. See
[simbo/packages#125](https://github.com/simbo/packages/issues/125).

### Errors

| Error                    | Thrown when                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| `MissingHistoryError`    | The clone is shallow and lacks the ref, its commit, or the merge base; `ref` names the ref. |
| `InvalidChangesetsError` | `getReleasePlan()` finds problems, or the configuration is invalid; see `problems`.         |
| `Error`                  | `.changeset/`, the packages, or `pre.json` at a ref cannot be read, or a ref is unknown.    |

In GitHub Actions, fetch the full history for refs such as `origin/main`:

```yaml
- uses: actions/checkout@v7
  with:
    fetch-depth: 0
```

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
