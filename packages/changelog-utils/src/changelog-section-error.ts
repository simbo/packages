import type { ChangelogSectionErrorDetails, ChangelogSectionErrorReason } from './changelog-utils.types.js';

/**
 * An error thrown when the section of a version cannot be returned.
 */
export class ChangelogSectionError extends Error {
  public override readonly name = 'ChangelogSectionError';

  /**
   * Why no section can be returned.
   */
  public readonly reason: ChangelogSectionErrorReason;

  /**
   * The requested version, as given.
   */
  public readonly version: string;

  /**
   * The 1-based line numbers of the matching headings; empty if there are none.
   */
  public readonly lines: readonly number[];

  /**
   * Creates an error for a changelog section.
   *
   * @param message - The error message, including the version.
   * @param details - The reason, the version and the lines.
   */
  public constructor(message: string, details: ChangelogSectionErrorDetails) {
    super(message);
    this.reason = details.reason;
    this.version = details.version;
    this.lines = details.lines ?? [];
  }
}
