# Git Repository

📦
[**`@simbo/git-repository`**](https://npmjs.com/package/@simbo/git-repository)

Query a Git repository: find and check the **root of a working tree**, resolve
refs to commits, find merge bases, list remote-tracking branches, count commits,
list changed and deleted paths, compare files with deleted versions, list and
read the files at a commit, detect shallow clones and read remote URLs. Each
query runs Git, so the results match what Git itself sees, including linked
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

- `listRemoteBranches()` lists the remote-tracking branches, split into remote
  and branch name, also for remote names that contain `/`

- `countCommits()` counts the commits of a selection of revisions, optionally
  without those already on remote-tracking branches

- `toRevisionArguments()` builds the same selection as arguments for other Git
  commands, such as `git log`

- `listDeletedPaths()` lists the paths that a commit of a selection deleted,
  also behind merges

- `listDeletedFiles()` lists the deleted versions of files with their blobs, and
  `hashFiles()` hashes files of the working tree or at a commit to compare them
  with these versions

- `listTreeFiles()` lists the files at a commit

- `readTreeFile()` reads a file as it is at a commit

- `listChangedPaths()` lists the paths that differ between a commit and the
  working tree

- Caller values are never read as options by Git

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

Both functions take a directory, or options with the directory as `cwd` and
`env` (see "Environment Variables"), and default to `process.cwd()`. They never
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

`resolveCommit()` resolves annotated tags to their commit, rejects negated refs
such as `^HEAD` and never reads a ref that starts with a dash as an option, so
the SHA is safe to pass on to other Git commands. `findMergeBase()` resolves
both refs with `resolveCommit()` before it runs `git merge-base`.
`getRemoteUrl()` never reads a remote name that starts with a dash as an option,
and applies `url.<base>.insteadOf` rewrites from the Git configuration.

### Remote Branches and Commit Counts

```ts
import {
  countCommits,
  listRemoteBranches,
  toRevisionArguments,
} from '@simbo/git-repository';

const branches = await listRemoteBranches();
// [{ remote: 'origin', name: 'main', ref: 'refs/remotes/origin/main' }, ...]

const originBranches = await listRemoteBranches({ remote: 'origin' });

// commits of a push that are not on any remote-tracking branch yet,
// except the pushed branch itself
const count = await countCommits({
  include: ['HEAD'],
  excludeRemoteBranches: { except: ['feature/login'] },
});

// the same selection for another Git command
const args = toRevisionArguments(
  { include: [headSha], exclude: [baseSha] },
  branches,
);
```

`listRemoteBranches()` lists the remote-tracking branches of all remotes, or of
`remote` only, sorted by ref. It leaves out the symbolic `<remote>/HEAD`. Remote
names may contain `/`, so it splits a ref such as `refs/remotes/a/b/main` by the
configured remotes into the remote `a/b` and the branch `main`. Git does not
allow a remote name that is a prefix of another one, so the split is
unambiguous. A ref of no configured remote, such as one created by a custom
refspec, is split after its first path segment.

`countCommits()` takes a commit selection and `cwd`:

| Option                  | Description                                                                                                                                                   | Default |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `include`               | The revisions whose history to count; at least one.                                                                                                           | none    |
| `exclude`               | The revisions whose history to leave out.                                                                                                                     | `[]`    |
| `excludeRemoteBranches` | `true` to leave out the commits on remote-tracking branches, or `{ except }` to keep the branches with these names, such as `main` for every `<remote>/main`. | `false` |

`countCommits()` resolves every revision with `resolveCommit()` first, so it
rejects ranges such as `a..b` and negated refs such as `^HEAD` and never reads a
revision that starts with a dash as an option. The symbolic `<remote>/HEAD`
never counts as a remote-tracking branch, so it does not keep an excepted branch
out. In a shallow clone, only the fetched commits are counted.

`toRevisionArguments()` builds the arguments that `countCommits()` passes to
`git rev-list --count`: the pseudo-options for the remote-tracking branches,
then `--end-of-options`, the included revisions and the excluded revisions with
a leading `^`. With `except`, it excludes `<remote>/HEAD` of every remote and
the excepted branches by exact patterns built from the remote-tracking branches
it gets, since a pattern such as `*/main` would also match
`origin/feature/main`; pass all of them, as `listRemoteBranches()` returns them.
It passes revisions on as given, so resolve untrusted revisions with
`resolveCommit()` first. Without included revisions, both functions throw a
`TypeError`. `toRevisionArguments()` also throws one, with `except`, for a
remote-tracking branch whose ref is invalid or does not match its remote and
name, so that no value can widen a pattern.

### Deleted Paths and Files at a Commit

```ts
import { listDeletedPaths, listTreeFiles } from '@simbo/git-repository';

// paths below .changeset that any commit on main or release deleted
const deleted = await listDeletedPaths({
  include: ['main', 'release'],
  paths: ['.changeset'],
});
// ['.changeset/brave-cats-dance.md', ...]

// only the deletions since v1.0.0
const recent = await listDeletedPaths({
  include: ['HEAD'],
  exclude: ['v1.0.0'],
});

const files = await listTreeFiles('origin/main', { paths: ['.changeset'] });
```

`listDeletedPaths()` takes the same commit selection as `countCommits()`, and
both functions take `paths` and `cwd`. The paths are relative to `cwd`, with `/`
as separator, and are matched literally, so `*` is no wildcard; a directory
matches everything below it. Without `paths`, both functions cover the whole
directory `cwd`; an empty list returns no paths. Both return paths relative to
`cwd`, sorted by their bytes as Git sorts them, and leave out paths outside
`cwd`. They decode paths as UTF-8, so a path that is no valid UTF-8 comes back
with replacement characters. Both reject with a `GitError` for a path outside
the repository. An empty path stands for `cwd` itself. Paths stay literal also
when `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` or `GIT_ICASE_PATHSPECS` are
set; the functions remove these variables for Git.

`listDeletedPaths()` runs `git log --diff-filter=D` over the selection and
returns each deleted path once. It follows all parents of merges, so a merge
that drops a path of one of its parents counts as deleting it, and a merge that
brings a path back does not hide the commit that deleted it. Renames count as
deletions, whatever `diff.renames` or `log.follow` say, and `log.showSignature`
is ignored. Mind its limits:

- A path that was deleted and added again later still counts as deleted. To tell
  whether a file has the contents of a deleted version, use
  `listDeletedFiles()`.
- In a shallow clone, the commits that were not fetched and the oldest fetched
  commits do not count, so their deletions are missed without an error. Check
  with `isShallowRepository()` and fetch the full history if that matters.

`listTreeFiles()` resolves the ref with `resolveCommit()` and lists the files
stored at that commit with `git ls-tree -r`, regardless of the working tree.
Symbolic links count as files; submodules do not.

### Deleted Versions of Files

```ts
import { hashFiles, listDeletedFiles } from '@simbo/git-repository';

// the versions of changesets that any commit on main deleted
const deleted = await listDeletedFiles({
  include: ['main'],
  paths: ['.changeset'],
});
// [{ path: '.changeset/brave-cats-dance.md', object: '3b18e512…' }, ...]

// whether the file in the working tree has the contents of a deleted version
const [object] = await hashFiles(['.changeset/brave-cats-dance.md']);
const restored = deleted.some(
  file =>
    file.path === '.changeset/brave-cats-dance.md' && file.object === object,
);

// the same for the file at a commit
const [atHead] = await hashFiles(['.changeset/brave-cats-dance.md'], {
  ref: 'HEAD',
});
```

`listDeletedFiles()` selects the deletions as `listDeletedPaths()` does, with
the same options and limits, and returns each path with the blob it had before
the deletion. A path that was deleted several times with different contents
comes back once per blob. The result is sorted by path, as with
`listDeletedPaths()`, and then by blob. Deleted submodules are left out.

`hashFiles()` returns the blobs that Git stores, or would store, for files,
without storing them, in the order of the paths and with `undefined` for a path
that is no file or symbolic link, such as a missing path, a directory or a
submodule. Without `ref`, it hashes the working tree: regular files with one
`git hash-object` for all of them, so the clean filters and line ending
conversion of their attributes apply, as for `git add`, and symbolic links as
the path they point to with `/` as separator, as Git stores them, also on
Windows. The paths are relative to `cwd` or absolute, and a file that disappears
while Git reads it counts as missing. With `ref`, it reads the blobs at that
commit with `git ls-tree`; the paths are then relative to `cwd` and treated as
for `readTreeFile()`, an absolute path rejects with a `TypeError`, and a path
outside the repository makes the whole call reject with a `GitError`.

### Reading a File at a Commit

```ts
import { readTreeFile } from '@simbo/git-repository';

const pre = await readTreeFile('origin/main', '.changeset/pre.json');
// '{ "mode": "pre", ... }', or undefined without the file
```

`readTreeFile()` resolves the ref with `resolveCommit()` and reads the file
stored at that commit, regardless of the working tree and the index. The path is
relative to `cwd`, with `/` as separator, and matched literally, so `*` is no
wildcard. It is normalized, so `./a.txt` and `docs//a.txt` work, and may point
to a parent directory of `cwd` inside the repository, such as `../package.json`.
The function returns the contents untrimmed and decoded as UTF-8 without a
leading byte order mark, as `TextDecoder` does, or `undefined` if there is no
file at the path at that commit, also if the path is a directory or a submodule
there. A symbolic link is read as the path it points to. It rejects with a
`TypeError` for an absolute path and with a `GitError` for a path outside the
repository.

### Changed Paths

```ts
import { listChangedPaths, findMergeBase } from '@simbo/git-repository';

const base = await findMergeBase('origin/main');

// paths that differ between the merge base and the working tree
const changed = await listChangedPaths(base);
// ['packages/a/src/index.ts', ...]

// only added and modified changesets
const changesets = await listChangedPaths(base, {
  paths: ['.changeset'],
  excludeDeleted: true,
});
```

`listChangedPaths()` resolves the ref with `resolveCommit()` and runs
`git diff --name-only` between the commit and the working tree, so committed,
staged and unstaged changes all count. It takes `paths` and `cwd` and returns
paths as `listDeletedPaths()` does. Mind how it differs from a plain `git diff`:

- Like `git diff`, it compares only paths that the commit or the index know:
  untracked files do not count, while a file added with `git add` or
  `git add --intent-to-add` does.
- A rename counts as the deletion of the old path and the addition of the new
  one, whatever `diff.renames` says, so both paths are listed.
- `excludeDeleted` leaves out deleted paths, including the old path of a rename,
  as `--diff-filter=d` does.
- Paths outside `cwd` are left out. To get all changed paths of a repository,
  pass its root as `cwd`, for example from `findGitRepositoryRoot()`.
- A submodule counts if its commit differs or, by default, if its working tree
  has changes of its own; `diff.ignoreSubmodules` and the `ignore` setting of
  the submodule apply.

### Environment Variables

All functions also take `env`, environment variables for their Git commands,
merged over `process.env`. A variable set to `undefined` is removed. Git sets
variables such as `GIT_DIR` and `GIT_INDEX_FILE` for hooks, which point Git to
the repository of the hook instead of `cwd`. To query the repository of `cwd`,
remove the variables that `git rev-parse --local-env-vars` lists, except
`GIT_CONFIG_PARAMETERS` and `GIT_CONFIG_COUNT`, which hold the configuration of
`git -c`. Git does the same when it switches to a submodule:

```ts
import { git } from '@simbo/git-exec';
import { resolveCommit } from '@simbo/git-repository';

const names = (await git(['rev-parse', '--local-env-vars'])).split('\n');
const env = Object.fromEntries(
  names
    .filter(
      name => name !== 'GIT_CONFIG_PARAMETERS' && name !== 'GIT_CONFIG_COUNT',
    )
    .map(name => [name, undefined]),
);

const sha = await resolveCommit('main', { cwd: '/path/to/repo', env });
```

### Errors

`resolveCommit()`, `findMergeBase()`, `isShallowRepository()`, `getRemoteUrl()`,
`listRemoteBranches()`, `countCommits()`, `listDeletedPaths()` and
`listTreeFiles()` reject with a `GitRepositoryError` whose `reason` tells what
went wrong. The failed Git command, if any, is its `cause`.

| `reason`          | Meaning                                                               |
| ----------------- | --------------------------------------------------------------------- |
| `no-repository`   | The directory is missing or Git cannot open a repository from it.     |
| `unknown-ref`     | The ref does not exist or does not point to a commit.                 |
| `no-merge-base`   | The refs have no history in common.                                   |
| `missing-history` | `unknown-ref` or `no-merge-base`, but in a shallow clone (see below). |
| `missing-remote`  | The remote does not exist and has no remote-tracking branches.        |

In a shallow clone, a ref or a merge base may be missing only because the
history was not fetched. Git cannot tell this apart from a ref that does not
exist, so `resolveCommit()`, `findMergeBase()` and every function that resolves
refs with it check whether the clone is shallow and then reject with
`missing-history` instead. Fetch the full history, for example with
`fetch-depth: 0` for `actions/checkout`, or treat it like `unknown-ref`.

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
