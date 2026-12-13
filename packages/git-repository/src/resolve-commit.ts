import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { getExitCode, toRepositoryError } from './git-failure.js';
import { GitRepositoryError } from './git-repository-error.js';
import type { GitRepositoryOptions } from './git-repository.types.js';
import { toMissingCommitError } from './to-missing-commit-error.js';

/**
 * The suffix that resolves a ref to the commit it points to.
 */
const PEEL_TO_COMMIT = '^{commit}';

/**
 * A full SHA-1 or SHA-256 object name.
 */
const FULL_SHA = /^(?:[\da-f]{40}|[\da-f]{64})$/u;

/**
 * Resolves a Git ref to the commit it points to.
 *
 * Runs `git rev-parse --verify --quiet --end-of-options <ref>^{commit}`, so that an annotated tag resolves to its
 * commit and a ref that starts with a dash is never read as an option. A negated ref such as `^HEAD` is rejected, so
 * the resolved SHA is safe to pass on to other Git commands.
 *
 * @param ref - The ref, such as a branch, a tag, `HEAD~1` or a SHA.
 * @param options - The directory of the repository.
 * @returns A promise that resolves to the full SHA of the commit.
 * @throws {GitRepositoryError} With the reason `unknown-ref` if the ref does not exist, does not point to a commit or
 * is negated, `missing-history` if the ref is missing in a shallow clone, or `no-repository` if the directory is missing or Git cannot
 * open a repository from it.
 * @throws {GitError} if Git cannot be started or is terminated.
 */
export async function resolveCommit(ref: string, options: GitRepositoryOptions = {}): Promise<string> {
  const { cwd: directory = cwd(), env } = options;
  let commit: string;
  try {
    commit = await git(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}${PEEL_TO_COMMIT}`], {
      cwd: directory,
      env,
    });
  } catch (error) {
    const repositoryError = await toRepositoryError(error, directory, env);
    // In a repository, `rev-parse --verify` fails only for the ref, with code 1 or with a fatal error.
    throw repositoryError === error && getExitCode(error) !== undefined
      ? await toMissingCommitError(
          `Cannot resolve the Git ref "${ref}" to a commit.`,
          'unknown-ref',
          error,
          directory,
          env,
        )
      : repositoryError;
  }
  // `rev-parse --verify` also accepts a negated ref such as `^HEAD` and prints `^<sha>`.
  if (!FULL_SHA.test(commit)) {
    throw new GitRepositoryError(`Cannot resolve the Git ref "${ref}" to a commit.`, 'unknown-ref', undefined);
  }
  return commit;
}
