import type { ReleaseTagErrorDetails, ReleaseTagErrorReason, TagPlaceholder } from './release-tag.types.js';

/**
 * An error thrown when a tag, a version or the parts of a tag are invalid.
 */
export class ReleaseTagError extends Error {
  public override readonly name = 'ReleaseTagError';

  /**
   * Why the input is invalid.
   */
  public readonly reason: ReleaseTagErrorReason;

  /**
   * The tag, if a tag was parsed.
   */
  public readonly tag: string | undefined;

  /**
   * The part that is invalid or missing.
   */
  public readonly part: TagPlaceholder | undefined;

  /**
   * The invalid value.
   */
  public readonly value: string | undefined;

  /**
   * The valid ways to split an ambiguous tag; empty for other reasons.
   */
  public readonly candidates: readonly Partial<Record<TagPlaceholder, string>>[];

  /**
   * Creates an error for a tag, a version or tag parts.
   *
   * @param message - The error message.
   * @param details - The reason and the values involved.
   */
  public constructor(message: string, details: ReleaseTagErrorDetails) {
    super(message);
    this.reason = details.reason;
    this.tag = details.tag;
    this.part = details.part;
    this.value = details.value;
    this.candidates = details.candidates ?? [];
  }
}
