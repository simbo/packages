import { ignoreNotFound, type Octokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-actions-utils';

import { GitHubTagError } from './github-tag-error.js';
import { MAX_TAG_DEPTH } from './github-tags-constants.js';
import type { TagInfo } from './github-tags.types.js';

/**
 * Reads a tag and resolves it to the commit it points to, following annotated
 * tag objects up to `MAX_TAG_DEPTH` levels.
 *
 * @param octokit - The Octokit client.
 * @param repository - The repository.
 * @param tag - The tag name.
 * @returns The tag, or `undefined` if it does not exist.
 * @throws {GitHubTagError} with reason `not-a-commit` if the tag does not point to a commit.
 */
export async function readTag(octokit: Octokit, repository: Repository, tag: string): Promise<TagInfo | undefined> {
  const response = await ignoreNotFound(octokit.rest.git.getRef({ ...repository, ref: `tags/${tag}` }));
  if (!response) {
    return undefined;
  }
  let { object } = response.data;
  const annotated = object.type === 'tag';
  let message: string | undefined;
  for (let depth = 0; object.type === 'tag' && depth < MAX_TAG_DEPTH; depth++) {
    const { data } = await octokit.rest.git.getTag({ ...repository, tag_sha: object.sha });
    message ??= data.message.replace(/\n+$/, '');
    ({ object } = data);
  }
  if (object.type !== 'commit') {
    throw new GitHubTagError(
      `The tag "${tag}" does not point to a commit (found: ${object.type}).`,
      'not-a-commit',
      tag,
    );
  }
  return { name: tag, commit: object.sha, annotated, ...(message !== undefined && { message }) };
}
