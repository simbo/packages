/**
 * An entry of a `SHA256SUMS` file: a file name and its SHA-256 digest.
 */
export interface Sha256SumsEntry {
  /**
   * The file name, as it appears in the line, usually relative to the
   * directory of the checksums file.
   */
  file: string;

  /**
   * The SHA-256 digest as 64 hexadecimal characters; lowercase in every entry
   * this package returns.
   */
  digest: string;
}

/**
 * The details of a {@link ChecksumMismatchError}.
 */
export interface ChecksumMismatchErrorDetails {
  /**
   * The name or path of the file whose digest does not match.
   */
  file: string;

  /**
   * The expected SHA-256 digest.
   */
  expected: string;

  /**
   * The actual SHA-256 digest of the file.
   */
  actual: string;
}
