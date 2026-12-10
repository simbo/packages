import { GitRepositoryError } from './git-repository-error.js';
import type { GitRepositoryErrorReason } from './git-repository.types.js';
import { isShallowRepository } from './is-shallow-repository.js';

/**
 * Creates the error for a commit that Git cannot find. In a shallow clone, the
 * commit may be missing only because the history is incomplete, so the reason
 * is `missing-history` instead of the given one.
 *
 * @param message - The error message.
 * @param reason - The reason for a repository with its complete history.
 * @param error - The error of the Git command.
 * @param directory - The directory the command ran in.
 * @returns A promise that resolves to the error to throw.
 * @throws {GitRepositoryError} With the reason `no-repository` if Git cannot open a repository from the directory.
 * @throws {GitError} if Git cannot be started for the check.
 */
export async function toMissingCommitError(
  message: string,
  reason: GitRepositoryErrorReason,
  error: unknown,
  directory: string,
): Promise<GitRepositoryError> {
  return (await isShallowRepository({ cwd: directory }))
    ? new GitRepositoryError(
        `${message} The clone is shallow, so the history may be incomplete.`,
        'missing-history',
        error,
      )
    : new GitRepositoryError(message, reason, error);
}
