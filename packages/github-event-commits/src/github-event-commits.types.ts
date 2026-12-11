import type { CommitSelection } from '@simbo/git-repository';
import type { EventRange } from '@simbo/github-actions-utils';

/**
 * The options of `resolveEventCommits()` and `getEventCommits()`.
 */
export interface EventCommitsOptions {
  /**
   * A directory inside the Git repository, such as the checkout of the
   * workflow run.
   *
   * @default process.cwd()
   */
  cwd?: string;
}

/**
 * Why the commits of an event are not the range from its base to its head.
 *
 * - `new-ref`: the event has no previous commit, such as the push of a new
 *   branch or tag
 * - `force-push`: the previous commit of a push is not in the complete
 *   repository, because a force push removed it from the history
 */
export type EventCommitsReason = 'new-ref' | 'force-push';

/**
 * The commits of an event, from its base to its head.
 */
export interface RangeEventCommits extends EventCommitsResult {
  /**
   * The commits reachable from the head but not from the base.
   */
  kind: 'range';

  /**
   * Always `undefined` for a range.
   */
  reason: undefined;
}

/**
 * The commits of an event without a usable base.
 */
export interface FallbackEventCommits extends EventCommitsResult {
  /**
   * - `unseen`: the commits reachable from the head but not from any other
   *   remote-tracking branch; the pushed branch itself does not count
   * - `history`: all commits reachable from the head, if there is no other
   *   remote-tracking branch to compare with
   */
  kind: 'unseen' | 'history';

  /**
   * Why the base cannot be used.
   */
  reason: EventCommitsReason;
}

/**
 * The commits a workflow event introduces.
 */
export type EventCommits = RangeEventCommits | FallbackEventCommits;

/**
 * The fields of every result of `resolveEventCommits()`.
 */
export interface EventCommitsResult {
  /**
   * How the commits were selected.
   */
  kind: 'range' | 'unseen' | 'history';

  /**
   * Why the commits are not the range, if they are not.
   */
  reason: EventCommitsReason | undefined;

  /**
   * The range of the event, as passed in.
   */
  range: EventRange;

  /**
   * The selected commits, with full SHAs, for `countCommits()` and
   * `toRevisionArguments()` of `@simbo/git-repository`.
   */
  selection: CommitSelection;

  /**
   * The arguments that select the commits in Git commands that walk the
   * history, such as `git log` or `git rev-list`. They end with
   * `--end-of-options`, so append paths only after `--`.
   */
  revisionArguments: string[];

  /**
   * The number of selected commits; in a shallow clone, only the fetched ones.
   */
  count: number;
}

/**
 * Why the commits of an event cannot be resolved.
 *
 * - `missing-head`: the head commit is not in the repository
 * - `missing-base`: the base commit is not in the repository, and the event is
 *   not a push to a complete clone, where this means a force push
 */
export type EventCommitsErrorReason = 'missing-head' | 'missing-base';
