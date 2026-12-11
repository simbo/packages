import type { GitHubTagErrorReason } from './github-tags.types.js';

/**
 * An error thrown when a tag cannot be read or created as requested.
 */
export class GitHubTagError extends Error {
  public override readonly name = 'GitHubTagError';

  /**
   * Why the tag cannot be read or created.
   */
  public readonly reason: GitHubTagErrorReason;

  /**
   * The tag name.
   */
  public readonly tag: string;

  /**
   * Creates an error for a tag.
   *
   * @param message - The error message.
   * @param reason - Why the tag cannot be read or created.
   * @param tag - The tag name.
   * @param cause - The error that caused it, if any.
   */
  public constructor(message: string, reason: GitHubTagErrorReason, tag: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.reason = reason;
    this.tag = tag;
  }
}
