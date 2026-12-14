import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { getExitCode } from './git-failure.js';
import type { MergeBaseOptions } from './git-repository.types.js';
import { resolveCommit } from './resolve-commit.js';
import { toMissingCommitError } from './to-missing-commit-error.js';

/**
 * The exit code of `git merge-base` for commits without a common ancestor.
 */
const NO_MERGE_BASE_EXIT_CODE = 1;

/**
 * Finds the merge base of a ref and `HEAD`, the best common ancestor of both.
 *
 * Resolves both refs with `resolveCommit()` and runs `git merge-base <commit> <commit>`. In a shallow clone, a ref or
 * the merge base may be missing only because the history is incomplete, which the reason `missing-history` tells.
 *
 * @param ref - The ref, such as a branch, a tag or a SHA.
 * @param options - The directory of the repository and the ref to find the merge base with.
 * @returns A promise that resolves to the full SHA of the merge base.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if a ref does not exist or does not point to a commit,
 * `no-merge-base` if the commits have no history in common, `missing-history` if either happens in a shallow clone,
 * or `no-repository` if the directory is missing or Git cannot open a repository from it.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function findMergeBase(ref: string, options: MergeBaseOptions = {}): Promise<string> {
  const { cwd: directory = cwd(), env, head = 'HEAD' } = options;
  const [commit, headCommit] = await Promise.all([
    resolveCommit(ref, { cwd: directory, env }),
    resolveCommit(head, { cwd: directory, env }),
  ]);
  try {
    return await git(['merge-base', commit, headCommit], { cwd: directory, env });
  } catch (error) {
    if (getExitCode(error) !== NO_MERGE_BASE_EXIT_CODE) throw error;
    throw await toMissingCommitError(
      `The Git refs "${ref}" and "${head}" have no history in common.`,
      'no-merge-base',
      error,
      directory,
      env,
    );
  }
}
