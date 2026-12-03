import type { FormatRepositoryOptions, GitHubRepository } from './github-repository.types.js';

/**
 * Formats a repository as `HOST/OWNER/NAME`, as the GitHub CLI accepts it
 * with `--repo`, or as `OWNER/NAME`.
 *
 * @param repository - The repository.
 * @param options - Options for formatting.
 * @returns The repository, such as `github.com/owner/name` or `owner/name`.
 */
export function formatRepository(repository: GitHubRepository, options: FormatRepositoryOptions = {}): string {
  const { includeHost = true } = options;
  const path = `${repository.owner}/${repository.name}`;
  return includeHost ? `${repository.host}/${path}` : path;
}
