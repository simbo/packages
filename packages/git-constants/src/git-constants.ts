/**
 * The default branch name for Git repositories.
 *
 * @deprecated Git configures the default branch per repository; read it from the repository.
 */
export const GIT_DEFAULT_BRANCH = 'main';

/**
 * The name of the Git folder that indicates a directory is a Git repository.
 *
 * @deprecated Use `'.git'` directly.
 */
export const GIT_FOLDER = '.git';

/**
 * The prefix for Git references, which includes branches, remotes, tags, and pulls.
 *
 * @deprecated Use `GIT_REFS_PREFIX` of `@simbo/git-refs`.
 */
export const GIT_REFS_PREFIX = 'refs/';

/**
 * The prefix for Git references related to branches.
 *
 * @deprecated Use `GIT_REFS_HEADS_PREFIX` of `@simbo/git-refs`.
 */
export const GIT_REFS_HEADS_PREFIX = 'refs/heads/';

/**
 * The prefix for Git references related to remotes.
 *
 * @deprecated Use `GIT_REFS_REMOTES_PREFIX` of `@simbo/git-refs`.
 */
export const GIT_REFS_REMOTES_PREFIX = 'refs/remotes/';

/**
 * The prefix for Git references related to tags.
 *
 * @deprecated Use `GIT_REFS_TAGS_PREFIX` of `@simbo/git-refs`.
 */
export const GIT_REFS_TAGS_PREFIX = 'refs/tags/';

/**
 * The prefix for Git references related to pull requests.
 *
 * @deprecated This prefix is wrong; GitHub uses `refs/pull/`. Use `GIT_REFS_PULL_PREFIX` of `@simbo/git-refs`.
 */
export const GIT_REFS_PULLS_PREFIX = 'refs/pulls/';

/**
 * The suffix for Git references related to pull requests.
 *
 * @deprecated Use `'/merge'` directly.
 */
export const GIT_REFS_PULLS_SUFFIX = '/merge';

/**
 * The length of the short SHA used in Git commit references.
 *
 * @deprecated Use `7` directly.
 */
export const GIT_SHA_SHORT_LENGTH = 7;
