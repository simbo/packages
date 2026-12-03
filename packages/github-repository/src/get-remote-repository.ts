import { cwd } from 'node:process';

import { git } from '@simbo/git-exec';

import { GitHubRepositoryError } from './github-repository-error.js';
import type { GitHubRepository, RemoteRepositoryOptions } from './github-repository.types.js';
import { parseRemoteUrl } from './parse-remote-url.js';

/**
 * Determines the GitHub repository of a Git remote, by its URL from
 * `git remote get-url`.
 *
 * @param options - The directory and the remote.
 * @returns The repository.
 * @throws {GitHubRepositoryError} With the reason `missing-remote` if the remote cannot be read, or `invalid-remote-url` if its URL is no repository URL.
 */
export async function getRemoteRepository(options: RemoteRepositoryOptions = {}): Promise<GitHubRepository> {
  const { cwd: directory = cwd(), remote = 'origin' } = options;
  let url: string;
  try {
    url = await git(['remote', 'get-url', remote], { cwd: directory });
  } catch (error) {
    throw new GitHubRepositoryError(
      `Cannot read the URL of the Git remote "${remote}".`,
      'missing-remote',
      undefined,
      error,
    );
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
