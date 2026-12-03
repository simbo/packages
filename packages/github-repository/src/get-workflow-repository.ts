import { env as processEnv } from 'node:process';

import { GitHubRepositoryError } from './github-repository-error.js';
import type { GitHubRepository } from './github-repository.types.js';
import { DEFAULT_HOST, parseRepository } from './parse-repository.js';

/**
 * Determines the repository that a GitHub Actions workflow runs in, from
 * `GITHUB_REPOSITORY` (`OWNER/NAME`) and the host of `GITHUB_SERVER_URL`,
 * with its port if it has one, which is `https://github.com` or the URL of a
 * GitHub Enterprise Server.
 *
 * @param env - The environment variables.
 * @returns The repository; the host is `github.com` if `GITHUB_SERVER_URL` is not set.
 * @throws {GitHubRepositoryError} With the reason `missing-environment` if `GITHUB_REPOSITORY` is not set, or `invalid-environment` if a variable is invalid.
 */
export function getWorkflowRepository(env: NodeJS.ProcessEnv = processEnv): GitHubRepository {
  const { GITHUB_REPOSITORY: repository = '', GITHUB_SERVER_URL: serverUrl = '' } = env;
  if (repository.trim() === '') {
    throw new GitHubRepositoryError('GITHUB_REPOSITORY is not set.', 'missing-environment');
  }
  const host = serverUrl.trim() === '' ? DEFAULT_HOST : URL.parse(serverUrl.trim())?.host;
  if (host === undefined || host === '') {
    throw new GitHubRepositoryError(
      `Invalid GITHUB_SERVER_URL "${serverUrl}" (expected a URL such as "https://github.com").`,
      'invalid-environment',
      serverUrl,
    );
  }
  if (repository.trim().split('/').length !== 2) {
    throw invalidRepository(repository);
  }
  try {
    return parseRepository(repository, { defaultHost: host });
  } catch (error) {
    throw invalidRepository(repository, error);
  }
}

/**
 * Creates the error for an invalid `GITHUB_REPOSITORY`.
 *
 * @param repository - The value.
 * @param cause - The error of parsing, if any.
 * @returns The error.
 */
function invalidRepository(repository: string, cause?: unknown): GitHubRepositoryError {
  return new GitHubRepositoryError(
    `Invalid GITHUB_REPOSITORY "${repository}" (expected OWNER/NAME).`,
    'invalid-environment',
    repository,
    cause,
  );
}
