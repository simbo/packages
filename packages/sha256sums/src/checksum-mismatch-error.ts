import type { ChecksumMismatchErrorDetails } from './sha256sums.types.js';

/**
 * An error thrown when the SHA-256 digest of a file does not match the
 * expected digest.
 */
export class ChecksumMismatchError extends Error {
  public override readonly name: string = 'ChecksumMismatchError';

  /**
   * The name or path of the file.
   */
  public readonly file: string;

  /**
   * The expected digest in lowercase.
   */
  public readonly expected: string;

  /**
   * The actual digest of the file in lowercase.
   */
  public readonly actual: string;

  /**
   * Creates an error for a file with an unexpected digest. Both digests are
   * stored in lowercase.
   *
   * @param details - The file and both digests.
   */
  public constructor(details: ChecksumMismatchErrorDetails) {
    const expected = details.expected.toLowerCase();
    const actual = details.actual.toLowerCase();
    super(`Checksum mismatch for ${details.file}: expected ${expected}, got ${actual}.`);
    this.file = details.file;
    this.expected = expected;
    this.actual = actual;
  }
}
