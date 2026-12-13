import { GitRepositoryError } from './git-repository-error.js';
import type { GitEnvironmentOptions, GitRepositoryErrorReason } from './git-repository.types.js';
import { isShallowRepository } from './is-shallow-repository.js';

/**
 * Creates the error for a commit that Git cannot find. In a shallow clone, the
 * commit may be missing only because the history is incomplete, so the reason
 * is `missing-history` instead of the given one. If the check for a shallow
 * clone fails, the error keeps the given reason, so that the error of the
 * original Git command is not replaced.
 *
 * @param message - The error message.
 * @param reason - The reason for a repository with its complete history.
 * @param error - The error of the Git command.
 * @param directory - The directory the command ran in.
 * @param env - The environment variables the command ran with.
 * @returns A promise that resolves to the error to throw.
 */
export async function toMissingCommitError(
  message: string,
  reason: GitRepositoryErrorReason,
  error: unknown,
  directory: string,
  env?: GitEnvironmentOptions['env'],
): Promise<GitRepositoryError> {
  let shallow: boolean;
  try {
    shallow = await isShallowRepository({ cwd: directory, env });
  } catch {
    shallow = false;
  }
  return shallow
    ? new GitRepositoryError(
        `${message} The clone is shallow, so the history may be incomplete.`,
        'missing-history',
        error,
      )
    : new GitRepositoryError(message, reason, error);
}
