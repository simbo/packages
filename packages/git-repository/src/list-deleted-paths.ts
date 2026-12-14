import { Buffer } from 'node:buffer';
import { cwd } from 'node:process';

import { toRepositoryError } from './git-failure.js';
import { gitWithLiteralPaths, splitNul, toPathspecs } from './git-paths.js';
import type { DeletedPathsOptions } from './git-repository.types.js';
import { resolveRevisionArguments } from './resolve-revision-arguments.js';

/**
 * The options of `git log` that select the paths each commit deleted, relative to the directory, without an output
 * format.
 *
 * `--no-follow` and `--no-show-signature` override `log.follow` and `log.showSignature`, `--full-history` keeps a merge that brought a path back from hiding the commit
 * that deleted it, `--diff-merges=separate` compares a merge with each parent, so that a merge that drops a path of
 * one of its parents counts, and `--no-renames` keeps a deletion from counting as a rename.
 */
export const LOG_DELETED = [
  'log',
  '--no-follow',
  '--no-show-signature',
  '--full-history',
  '--diff-merges=separate',
  '--no-renames',
  '--diff-filter=D',
  '--relative',
  '--format=',
  '-z',
];

/**
 * The options of `git log` that list the paths each commit deleted, separated by NUL.
 */
const LOG_DELETED_PATHS = [...LOG_DELETED, '--name-only'];

/**
 * Lists the paths that a commit of a selection deleted: the commits reachable from the included revisions, but not
 * from the excluded revisions and, with `excludeRemoteBranches`, not from the remote-tracking branches.
 *
 * Resolves all revisions with `resolveCommit()`, like `countCommits()`, and runs `git log --diff-filter=D` over the
 * selection, limited to `paths`. Merges count with each of their parents, so a merge that drops a path of one parent
 * counts as deleting it, and a merge that brings a path back does not hide the commit that deleted it. Paths outside
 * `cwd` are left out, also if a path points there. Paths are decoded as UTF-8, so a path that is no valid UTF-8 comes
 * back with replacement characters.
 *
 * A path that was deleted and added again later still counts as deleted. In a shallow clone, the commits that were not
 * fetched and the oldest fetched commits, whose parents are missing, do not count, so their deletions are missed
 * without an error; check with `isShallowRepository()` and fetch the full history if that matters.
 *
 * @param options - The directory of the repository, the commit selection and the paths.
 * @returns A promise that resolves to the deleted paths of files, relative to `cwd` with `/` as separator, each once
 * and sorted by their bytes, as Git sorts paths.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a revision does not exist or does not point to a
 * commit, `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git
 * cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, for example for a path outside the repository, cannot be started or is
 * terminated.
 */
export async function listDeletedPaths(options: DeletedPathsOptions): Promise<string[]> {
  const { cwd: directory = cwd(), env } = options;
  const revisionArguments = await resolveRevisionArguments(options, { cwd: directory, env });
  const pathspecs = toPathspecs(options);
  if (pathspecs.length === 0) return [];
  let output: Buffer;
  try {
    output = await gitWithLiteralPaths([...LOG_DELETED_PATHS, ...revisionArguments, '--', ...pathspecs], {
      cwd: directory,
      env,
    });
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
  const paths = splitNul(output).toSorted((a, b) => Buffer.compare(a, b));
  return paths
    .filter((path, index) => index === 0 || !path.equals(paths[index - 1]))
    .map(path => path.toString('utf8'));
}
