import type { EventCommitsErrorReason } from './github-event-commits.types.js';

/**
 * An error thrown when a commit of an event is missing from the repository.
 *
 * The `cause` is the `GitRepositoryError` of `@simbo/git-repository` with the
 * reason `unknown-ref` or `missing-history`.
 */
export class EventCommitsError extends Error {
  public override readonly name = 'EventCommitsError';

  /**
   * Which commit is missing.
   */
  public readonly reason: EventCommitsErrorReason;

  /**
   * The SHA of the missing commit.
   */
  public readonly sha: string;

  /**
   * Whether the repository is a shallow clone, which may lack the commit
   * because its history was not fetched.
   */
  public readonly shallow: boolean;

  /**
   * Creates an error for a missing commit.
   *
   * @param message - The error message.
   * @param reason - Which commit is missing.
   * @param sha - The SHA of the missing commit.
   * @param shallow - Whether the repository is a shallow clone.
   * @param cause - The error of resolving the commit.
   */
  public constructor(message: string, reason: EventCommitsErrorReason, sha: string, shallow: boolean, cause: unknown) {
    super(message, { cause });
    this.reason = reason;
    this.sha = sha;
    this.shallow = shallow;
  }
}
