import { ChecksumMismatchError as Sha256SumsChecksumMismatchError } from '@simbo/sha256sums';

import type { ChecksumMismatchErrorDetails } from './github-actions-tool-install.types.js';

/**
 * An error thrown when the checksum of a downloaded file does not match the
 * pinned checksum.
 *
 * It extends the `ChecksumMismatchError` of `@simbo/sha256sums`, with the URL
 * as `file`.
 */
export class ChecksumMismatchError extends Sha256SumsChecksumMismatchError {
  public override readonly name = 'ChecksumMismatchError';

  /**
   * The URL of the downloaded file.
   */
  public readonly url: string;

  /**
   * Creates an error for a downloaded file with an unexpected checksum.
   *
   * @param details - The URL and both checksums.
   */
  public constructor(details: ChecksumMismatchErrorDetails) {
    super({ file: details.url, expected: details.expected, actual: details.actual });
    this.url = details.url;
  }
}
