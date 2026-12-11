import type { ChecksumMismatchErrorDetails } from './github-actions-tool-install.types.js';

/**
 * An error thrown when the checksum of a downloaded file does not match the
 * pinned checksum.
 */
export class ChecksumMismatchError extends Error {
  public override readonly name = 'ChecksumMismatchError';

  /**
   * The URL of the downloaded file.
   */
  public readonly url: string;

  /**
   * The expected checksum in lowercase.
   */
  public readonly expected: string;

  /**
   * The actual checksum of the downloaded file in lowercase.
   */
  public readonly actual: string;

  /**
   * Creates an error for a downloaded file with an unexpected checksum.
   *
   * @param details - The URL and both checksums.
   */
  public constructor(details: ChecksumMismatchErrorDetails) {
    super(`Checksum mismatch for ${details.url}: expected ${details.expected}, got ${details.actual}.`);
    this.url = details.url;
    this.expected = details.expected;
    this.actual = details.actual;
  }
}
