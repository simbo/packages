import { hasStatus, HTTP_STATUS, type Octokit } from '@simbo/github-actions-octokit';
import type { Repository } from '@simbo/github-actions-utils';

import { GitHubTagError } from './github-tag-error.js';
import type { CreateTagOptions, CreateTagResult, TagInfo } from './github-tags.types.js';
import { readTag } from './read-tag.js';
import { writeTagObject } from './write-tag-object.js';

/**
 * Accepts an existing tag only if it points to the commit and has the
 * requested kind.
 *
 * @param existing - The existing tag.
 * @param options - The requested tag.
 * @throws {GitHubTagError} with reason `conflict` otherwise.
 */
function assertSameTag(existing: TagInfo, options: CreateTagOptions): void {
  const { tag, commit } = options;
  if (existing.commit !== commit) {
    throw new GitHubTagError(
      `Failed to create the tag "${tag}": it already exists on ${existing.commit}, not on ${commit}.`,
      'conflict',
      tag,
    );
  }
  const annotated = options.message !== undefined;
  if (existing.annotated === annotated) {
    return;
  }
  const kind = (isAnnotated: boolean): string => (isAnnotated ? 'an annotated' : 'a lightweight');
  throw new GitHubTagError(
    `Failed to create the tag "${tag}": it already exists on ${commit} as ${kind(existing.annotated)} tag, not as ${kind(annotated)} tag.`,
    'conflict',
    tag,
  );
}

/**
 * Creates a tag on a commit: an annotated tag object if a message is given,
 * otherwise a lightweight tag. GitHub does not sign tag objects created
 * through the API; the tagger is the identity of the token.
 *
 * An existing tag of the same kind on the same commit is accepted, so a re-run
 * completes the tags of an interrupted run; its message is not compared. If
 * the tag is created meanwhile by another run, the same check applies. If the
 * reference cannot be created after the tag object, the tag object stays
 * unreferenced, which is harmless.
 *
 * @param octokit - The Octokit client.
 * @param repository - The repository.
 * @param options - The tag to create.
 * @returns `created` if the tag was created, `exists` if it existed already as requested.
 * @throws {GitHubTagError} with reason `conflict` if the tag exists on another commit or of another kind,
 * `not-allowed` if creating the reference fails with 422 and no tag exists, such as by a ruleset,
 * or `not-a-commit` if the existing tag does not point to a commit.
 */
export async function createTag(
  octokit: Octokit,
  repository: Repository,
  options: CreateTagOptions,
): Promise<CreateTagResult> {
  const existing = await readTag(octokit, repository, options.tag);
  if (existing) {
    assertSameTag(existing, options);
    return 'exists';
  }

  const sha = await writeTagObject(octokit, repository, options);
  try {
    await octokit.rest.git.createRef({ ...repository, ref: `refs/tags/${options.tag}`, sha });
    return 'created';
  } catch (error) {
    if (!hasStatus(error, HTTP_STATUS.UNPROCESSABLE_ENTITY)) {
      throw error;
    }
    // The tag was created meanwhile, or a ruleset forbids it.
    let created: TagInfo | undefined;
    try {
      created = await readTag(octokit, repository, options.tag);
    } catch {
      // Reported below with the error of creating the reference.
    }
    if (!created) {
      throw new GitHubTagError(
        `Failed to create the tag "${options.tag}": it already exists or is not allowed.`,
        'not-allowed',
        options.tag,
        error,
      );
    }
    assertSameTag(created, options);
    return 'exists';
  }
}
