/**
 * An error thrown when a SARIF report cannot be read: it is no valid JSON, or
 * it is no object with a `runs` array.
 */
export class SarifError extends Error {
  public override readonly name = 'SarifError';

  /**
   * Creates an error for a SARIF report.
   *
   * @param message - The error message.
   * @param options - The options of the error, such as the cause.
   */
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}
