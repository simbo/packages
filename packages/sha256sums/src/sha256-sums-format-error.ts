/**
 * An error thrown when the content of a `SHA256SUMS` file has a malformed line
 * or lists a file name twice.
 */
export class Sha256SumsFormatError extends Error {
  public override readonly name = 'Sha256SumsFormatError';

  /**
   * The number of the offending line, starting at 1.
   */
  public readonly line: number;

  /**
   * Creates an error for a line of a `SHA256SUMS` file.
   *
   * @param message - The error message, including the line number.
   * @param line - The number of the offending line, starting at 1.
   */
  public constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}
