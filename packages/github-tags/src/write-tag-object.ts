import type { Octokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-actions-utils';

import type { CreateTagOptions } from './github-tags.types.js';

/**
 * Creates the annotated tag object for a tag with a message.
 *
 * @param octokit - The Octokit client.
 * @param repository - The repository.
 * @param options - The tag.
 * @returns The SHA the reference points to: the tag object, or the commit for a lightweight tag.
 */
export async function writeTagObject(
  octokit: Octokit,
  repository: Repository,
  options: CreateTagOptions,
): Promise<string> {
  if (options.message === undefined) {
    return options.commit;
  }
  const { data } = await octokit.rest.git.createTag({
    ...repository,
    tag: options.tag,
    message: options.message,
    object: options.commit,
    type: 'commit',
  });
  return data.sha;
}
