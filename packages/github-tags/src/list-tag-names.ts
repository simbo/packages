import type { Octokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-actions-utils';

/**
 * Lists the names of all tags that start with a prefix, across all pages.
 *
 * @param octokit - The Octokit client.
 * @param repository - The repository.
 * @param prefix - The prefix, such as `v`; empty for all tags.
 * @returns The tag names, in the order of the API.
 */
export async function listTagNames(octokit: Octokit, repository: Repository, prefix = ''): Promise<string[]> {
  const refs = await octokit.paginate(octokit.rest.git.listMatchingRefs, {
    ...repository,
    ref: `tags/${prefix}`,
  });
  return refs.map(({ ref }) => ref.replace(/^refs\/tags\//, ''));
}
