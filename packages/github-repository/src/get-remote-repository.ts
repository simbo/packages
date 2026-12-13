import { getRemoteUrl, GitRepositoryError } from '@simbo/git-repository';
import { parseRemoteUrl, type GitHubRepository } from '@simbo/github-utils';

import { GitHubRepositoryError } from './github-repository-error.js';
import type { RemoteRepositoryOptions } from './github-repository.types.js';

/**
 * Determines the GitHub repository of a Git remote, by its URL from
 * `getRemoteUrl()` of `@simbo/git-repository`.
 *
 * @param options - The directory and the remote.
 * @returns The repository.
 * @throws {GitHubRepositoryError} With the reason `missing-remote` if the remote or the repository does not exist, or `invalid-remote-url` if its URL is no repository URL.
 */
export async function getRemoteRepository(options: RemoteRepositoryOptions = {}): Promise<GitHubRepository> {
  const { remote = 'origin' } = options;
  let url: string;
  try {
    url = await getRemoteUrl(options);
  } catch (error) {
    if (!(error instanceof GitRepositoryError)) throw error;
    throw new GitHubRepositoryError(error.message, 'missing-remote', undefined, error);
  }
  const repository = parseRemoteUrl(url);
  if (repository === undefined) {
    throw new GitHubRepositoryError(
      `The Git remote "${remote}" has the URL "${url}", which is no GitHub repository URL.`,
      'invalid-remote-url',
      url,
    );
  }
  return repository;
}
