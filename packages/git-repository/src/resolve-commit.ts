import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { getExitCode, toRepositoryError } from './git-failure.js';
import type { GitRepositoryOptions } from './git-repository.types.js';
import { toMissingCommitError } from './to-missing-commit-error.js';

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
 * `missing-history` if that happens in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git cannot be started or is terminated.
 */
export async function resolveCommit(ref: string, options: GitRepositoryOptions = {}): Promise<string> {
  const { cwd: directory = cwd() } = options;
  try {
    return await git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}${PEEL_TO_COMMIT}`], {
      cwd: directory,
    });
  } catch (error) {
    const repositoryError = await toRepositoryError(error, directory);
    // In a repository, `rev-parse --verify` fails only for the ref, with code 1 or with a fatal error.
    throw repositoryError === error && getExitCode(error) !== undefined
      ? await toMissingCommitError(`Cannot resolve the Git ref "${ref}" to a commit.`, 'unknown-ref', error, directory)
      : repositoryError;
  }
}
