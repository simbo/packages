# @simbo/git-repository

## 2.5.0

### Minor Changes

- 941018c: Add `listDeletedFiles()` and `hashFiles()` to compare files with
  their deleted versions.

  - `listDeletedFiles()` takes the options of `listDeletedPaths()` and returns
    each deleted path with the blob it had before the deletion, once per blob,
    from `git log --raw`. Deleted submodules are left out.
  - `hashFiles()` returns the blobs of files in the order of the paths, or
    `undefined` for a path that is no file or symbolic link. In the working
    tree, it hashes all regular files with one `git hash-object`, with the
    filters of their attributes, and symbolic links as Git stores them. With
    `ref`, it reads the blobs at that commit with `git ls-tree`.
  - The new types `DeletedFile` and `HashFilesOptions` describe an entry of
    `listDeletedFiles()` and the options of `hashFiles()`.

## 2.4.0

### Minor Changes

- 22f4efd: Add `listChangedPaths()`, which lists the paths that differ between a
  commit and the working tree, like `git diff --name-only <commit>`.

  - Resolves the ref with `resolveCommit()`; committed, staged and unstaged
    changes count, untracked files do not.
  - Takes `cwd`, `env` and literal `paths`, and returns paths relative to `cwd`,
    sorted by their bytes, without paths outside `cwd`.
  - Lists a rename as its old and its new path, whatever `diff.renames` says.
  - The option `excludeDeleted` leaves out deleted paths.
  - Adds the type `ChangedPathsOptions`.

- 22f4efd: Add `readTreeFile()`, which reads a file as it is at a commit,
  regardless of the working tree.

  - Resolves the ref with `resolveCommit()`; an unknown ref is a
    `GitRepositoryError`, an absolute path a `TypeError`.
  - Takes a literal path relative to `cwd`, also in a parent directory, and
    `env`; the path is normalized, so `./a.txt` works.
  - Returns the contents as UTF-8 text without a leading byte order mark, or
    `undefined` if there is no file at the path at that commit, also for a
    directory or a submodule.

### Patch Changes

- 22f4efd: Match `paths` literally also when environment variables change how
  Git reads pathspecs.

  - `listDeletedPaths()` and `listTreeFiles()` pass `--literal-pathspecs`
    instead of the `:(literal)` prefix, which `GIT_LITERAL_PATHSPECS=1` turned
    into part of the path, so that no path matched.
  - They remove `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` and
    `GIT_ICASE_PATHSPECS` from the environment of Git, which would otherwise
    conflict with literal matching or make it case-insensitive.
  - An empty path still stands for the directory itself, as Git rejects an empty
    pathspec.

## 2.3.0

### Minor Changes

- 6e55e7d: Add the option `env` to run the Git commands of a query with other
  environment variables.

  - All functions accept `env`, merged over `process.env`; a variable set to
    `undefined` is removed.
  - `findGitRepositoryRoot()` and `isGitRepositoryRoot()` also take options with
    `cwd` and `env` instead of a directory; a directory still works.
  - Callers can remove variables such as `GIT_DIR` and `GIT_INDEX_FILE` that Git
    sets for hooks, so that a query runs on the repository of `cwd`.

## 2.2.0

### Minor Changes

- 1a9458d: Add queries for the paths deleted in the history and the files at a
  commit.

  - `listDeletedPaths()` lists the paths that a commit of a selection deleted,
    each once and sorted. It takes the same commit selection as `countCommits()`
    and follows all parents of merges, so a merge that drops a path counts and a
    merge that brings a path back does not hide its deletion.
  - `listTreeFiles()` lists the files at a commit, including symbolic links,
    without submodules.
  - Both take `paths`, relative to `cwd` and matched literally, and return paths
    relative to `cwd`.
  - A path deleted and added again still counts as deleted, and a shallow clone
    misses older deletions without an error.
  - The package description and keywords mention both queries.

## 2.1.3

### Patch Changes

- Updated dependencies [c9005b5]
  - @simbo/accessible@3.2.0

## 2.1.2

### Patch Changes

- Updated dependencies [72bc537]
  - @simbo/accessible@3.1.0

## 2.1.1

### Patch Changes

- Updated dependencies [f1a14ee]
  - @simbo/git-refs@1.1.0

## 2.1.0

### Minor Changes

- aa68f8e: Add `listRemoteBranches()`, `countCommits()` and
  `toRevisionArguments()` to query remote-tracking branches and count commits.

  - `listRemoteBranches()` lists the remote-tracking branches as
    `{ remote, name, ref }`, of all remotes or of `remote` only, without the
    symbolic `<remote>/HEAD`. Refs are split with `parseRef()` of
    `@simbo/git-refs` and by the configured remotes, so remote names that
    contain `/` are supported; refs of no configured remote are split after
    their first path segment.
  - `countCommits()` counts the commits of a `CommitSelection`: `include`,
    `exclude` and `excludeRemoteBranches` (`true` or `{ except }` with branch
    names on any remote). It resolves every revision with `resolveCommit()`, so
    unknown revisions reject with `unknown-ref`, or `missing-history` in a
    shallow clone, and ranges or revisions that start with a dash are never read
    as such.
  - `toRevisionArguments()` builds the arguments of a selection for other Git
    commands, such as `git log`. With `except`, `<remote>/HEAD` and the excepted
    branches are excluded by exact `--exclude=<remote>/<branch>` patterns, since
    a glob such as `*/<branch>` would also match `origin/feature/<branch>`; all
    revisions follow `--end-of-options`. With `except`, it throws a `TypeError`
    for a remote-tracking branch whose ref is invalid or does not match its
    remote and name.
  - New types `RemoteBranch`, `RemoteBranchesOptions`, `CommitSelection` and
    `CountCommitsOptions`.
  - `listRemoteBranches()` rejects with `missing-remote` for a remote that is
    not configured and has no branches; this `GitRepositoryError` has no
    `cause`.
  - New runtime dependency `@simbo/git-refs`.

### Patch Changes

- aa68f8e: Reject negated refs such as `^HEAD` in `resolveCommit()`.

  - `git rev-parse --verify` accepts `^HEAD^{commit}` and prints `^<sha>`, which
    `resolveCommit()` returned as if it were a SHA. It now rejects every result
    that is no full SHA with `unknown-ref`; this `GitRepositoryError` has no
    `cause`.
  - `findMergeBase()` rejects such refs the same way.

## 2.0.0

### Major Changes

- 34102ee: Reject a ref missing from a shallow clone with the new reason
  `missing-history` instead of `unknown-ref`.

  - `resolveCommit()` checks whether the clone is shallow when it cannot resolve
    a ref. In a shallow clone it rejects with `missing-history`, in a clone with
    its complete history still with `unknown-ref`.
  - The message names the shallow clone as a possible cause, because Git cannot
    tell a ref outside the fetched history apart from a ref that does not exist.

  Migration: code that checks `reason === 'unknown-ref'` also needs to handle
  `missing-history` for shallow clones, for example in CI checkouts with a fetch
  depth. `GitRepositoryErrorReason` has new members, so exhaustive checks over
  it need the new cases.

### Minor Changes

- 34102ee: Add `findMergeBase()` to find the merge base of a ref and `HEAD`.

  - Both refs are resolved with `resolveCommit()`, so a ref that starts with a
    dash is never read as an option; the option `head` replaces `HEAD`.
  - Refs without history in common reject with the new reason `no-merge-base`,
    or with `missing-history` in a shallow clone.

## 1.0.1

### Patch Changes

- ef863df: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the package itself is unchanged.

## 1.0.0

### Major Changes

- e79c771: Add package `@simbo/git-repository` to query a Git repository with
  Git itself, including linked worktrees and submodules. It takes over
  `@simbo/find-git-repository-root` and `@simbo/is-git-repository-root` with the
  same behavior.

  - `findGitRepositoryRoot()` finds the root of the working tree that contains a
    directory, and `isGitRepositoryRoot()` checks whether a directory is such a
    root.
  - `resolveCommit()` resolves a ref to the full SHA of its commit, peels
    annotated tags, and never reads a ref that starts with a dash as an option.
  - `isShallowRepository()` checks whether a clone has an incomplete history.
  - `getRemoteUrl()` reads the URL of a remote, by default `origin`.
  - Throws a `GitRepositoryError` with a `reason` (`no-repository`,
    `unknown-ref`, `missing-remote`) where the caller can act on the error, and
    the `GitError` of `@simbo/git-exec` otherwise.
