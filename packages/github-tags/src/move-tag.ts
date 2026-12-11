import type { Octokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-actions-utils';

import type { MoveTagOptions } from './github-tags.types.js';
import { writeTagObject } from './write-tag-object.js';

/**
 * Creates a tag or moves an existing one to a commit, such as a floating
 * version tag like `v1`. With a message, the tag becomes an annotated tag
 * object; GitHub does not sign it.
 *
 * Moving a tag is always a forced update, since tags do not need to move
 * forward like branches.
 *
 * @param octokit - The Octokit client.
 * @param repository - The repository.
 * @param options - The tag, its commit, its message, and whether it exists.
 */
export async function moveTag(octokit: Octokit, repository: Repository, options: MoveTagOptions): Promise<void> {
  const sha = await writeTagObject(octokit, repository, options);
  await (options.exists
    ? octokit.rest.git.updateRef({ ...repository, ref: `tags/${options.tag}`, sha, force: true })
    : octokit.rest.git.createRef({ ...repository, ref: `refs/tags/${options.tag}`, sha }));
}
