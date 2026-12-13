import { Buffer } from 'node:buffer';
import { cwd } from 'node:process';

import { toRepositoryError } from './git-failure.js';
import { gitWithLiteralPaths, splitNul, toPathspecs } from './git-paths.js';
import type { ChangedPathsOptions } from './git-repository.types.js';
import { resolveCommit } from './resolve-commit.js';

/**
 * The options of `git diff` that list the paths that differ between a commit and the working tree, relative to the
 * directory, separated by NUL.
 *
 * `--no-renames` lists a rename as the deletion of the old path and the addition of the new one, whatever
 * `diff.renames` says.
 */
const DIFF_CHANGED_PATHS = ['diff', '--no-renames', '--name-only', '--relative', '-z'];

/**
 * The filter of `git diff` that leaves out deleted paths.
 */
const NOT_DELETED = '--diff-filter=d';

/**
 * Lists the paths that differ between a commit and the working tree, staged or not.
 *
 * Resolves the ref with `resolveCommit()` and runs `git diff --name-only --no-renames` between the commit and the
 * working tree, limited to `paths`. Like `git diff`, it compares only the paths that the commit or the index know, so
 * untracked files do not count; a file added with `git add` or `git add --intent-to-add` does. A rename counts as the
 * deletion of the old path and the addition of the new one, whatever `diff.renames` says. A submodule counts if its
 * commit differs or, unless `diff.ignoreSubmodules` or its `ignore` setting say otherwise, if its working tree has
 * changes. Paths outside `cwd` are left out, also if a path points there. Paths are decoded as UTF-8, so a path
 * that is no valid UTF-8 comes back with replacement characters.
 *
 * @param ref - The ref to compare the working tree with, such as a branch, a tag or a SHA.
 * @param options - The directory of the repository, the paths and whether to leave out deleted paths.
 * @returns A promise that resolves to the changed paths, relative to `cwd` with `/` as separator, sorted by their bytes,
 * as Git sorts paths.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist or does not point to a commit,
 * `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function listChangedPaths(ref: string, options: ChangedPathsOptions = {}): Promise<string[]> {
  const { cwd: directory = cwd(), env, excludeDeleted = false } = options;
  const commit = await resolveCommit(ref, { cwd: directory, env });
  const pathspecs = toPathspecs(options);
  if (pathspecs.length === 0) return [];
  const filter = excludeDeleted ? [NOT_DELETED] : [];
  let output: Buffer;
  try {
    output = await gitWithLiteralPaths([...DIFF_CHANGED_PATHS, ...filter, commit, '--', ...pathspecs], {
      cwd: directory,
      env,
    });
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  // `diff.orderFile` can change the order of `git diff`.
  return splitNul(output)
    .toSorted((a, b) => Buffer.compare(a, b))
    .map(path => path.toString('utf8'));
}
