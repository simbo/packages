import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { assertGitExited, toRepositoryError } from './git-failure.js';
import { GitRepositoryError } from './git-repository-error.js';
import type { GitRepositoryOptions } from './git-repository.types.js';

/**
 * The exit code of `git rev-parse --verify --quiet` for a ref that cannot be
 * resolved.
 */
const UNKNOWN_REF_EXIT_CODE = 1;

/**
 * The suffix that resolves a ref to the commit it points to.
 */
const PEEL_TO_COMMIT = '^{commit}';

/**
 * Resolves a Git ref to the commit it points to.
 *
 * Runs `git rev-parse --verify --quiet --end-of-options <ref>^{commit}`, so that an annotated tag resolves to its
 * commit and a ref that starts with a dash is never read as an option. The resolved SHA is safe to pass on to other
 * Git commands.
 *
 * @param ref - The ref, such as a branch, a tag, `HEAD~1` or a SHA.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the full SHA of the commit.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist or does not point to a commit,
 * or `no-repository` if Git cannot open a repository from the directory.
 * @throws {GitError} if Git fails otherwise, cannot be started or is terminated.
 */
export async function resolveCommit(ref: string, options: GitRepositoryOptions = {}): Promise<string> {
  const { cwd: directory = cwd() } = options;
  try {
    return await git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}${PEEL_TO_COMMIT}`], {
      cwd: directory,
    });
  } catch (error) {
    assertGitExited(error);
    throw error.exitCode === UNKNOWN_REF_EXIT_CODE
      ? new GitRepositoryError(`Cannot resolve the Git ref "${ref}" to a commit.`, 'unknown-ref', error)
      : toRepositoryError(error, directory);
  }
}
