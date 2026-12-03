/**
 * The prefix of all refs.
 */
export const GIT_REFS_PREFIX = 'refs/';

/**
 * The prefix of branches.
 */
export const GIT_REFS_HEADS_PREFIX = `${GIT_REFS_PREFIX}heads/`;

/**
 * The prefix of tags.
 */
export const GIT_REFS_TAGS_PREFIX = `${GIT_REFS_PREFIX}tags/`;

/**
 * The prefix of remote-tracking branches.
 */
export const GIT_REFS_REMOTES_PREFIX = `${GIT_REFS_PREFIX}remotes/`;

/**
 * The prefix of the pull request refs of GitHub, such as `refs/pull/123/merge`
 * and `refs/pull/123/head`.
 */
export const GIT_REFS_PULL_PREFIX = `${GIT_REFS_PREFIX}pull/`;
