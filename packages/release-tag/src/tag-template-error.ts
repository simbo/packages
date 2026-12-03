import type { TagTemplateErrorReason } from './release-tag.types.js';

/**
 * An error thrown when a tag template is invalid.
 */
export class TagTemplateError extends Error {
  public override readonly name = 'TagTemplateError';

  /**
   * The template as given.
   */
  public readonly format: string;

  /**
   * Why the template is invalid.
   */
  public readonly reason: TagTemplateErrorReason;

  /**
   * Creates an error for a tag template.
   *
   * @param message - The error message, including the template.
   * @param format - The template as given.
   * @param reason - Why the template is invalid.
   */
  public constructor(message: string, format: string, reason: TagTemplateErrorReason) {
    super(message);
    this.format = format;
    this.reason = reason;
  }
}
