import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { toRepositoryError } from './git-failure.js';
import type { CountCommitsOptions } from './git-repository.types.js';
import { resolveRevisionArguments } from './resolve-revision-arguments.js';

/**
 * Counts the commits of a selection: the commits reachable from the included revisions, but not from the excluded
 * revisions and, with `excludeRemoteBranches`, not from the remote-tracking branches.
 *
 * Resolves all revisions with `resolveCommit()`, so that a revision that starts with a dash is never read as an option
 * and ranges such as `a..b` or negated refs such as `^HEAD` are rejected, and runs `git rev-list --count` with the
 * arguments of `toRevisionArguments()`. In a shallow clone, only the fetched commits are counted.
 *
 * @param options - The directory of the repository and the commit selection.
 * @returns A promise that resolves to the number of commits.
 * @throws {TypeError} if the selection includes no revision.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a revision does not exist or does not point to a
 * commit, `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git
 * cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function countCommits(options: CountCommitsOptions): Promise<number> {
  const { cwd: directory = cwd(), env } = options;
  const revisionArguments = await resolveRevisionArguments(options, { cwd: directory, env });
  try {
    return Number(await git(['rev-list', '--count', ...revisionArguments], { cwd: directory, env }));
  } catch (error) {
    throw await toRepositoryError(error, directory, env);
  }
}
