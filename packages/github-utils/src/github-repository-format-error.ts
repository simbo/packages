/**
 * An error thrown when a value is no repository in the format
 * `[HOST/]OWNER/NAME`.
 */
export class GitHubRepositoryFormatError extends Error {
  public override readonly name = 'GitHubRepositoryFormatError';

  /**
   * The value that was parsed.
   */
  public readonly value: string;

  /**
   * Creates an error for an invalid repository value.
   *
   * @param value - The value that was parsed.
   */
  public constructor(value: string) {
    super(`Invalid repository "${value}" (expected [HOST/]OWNER/NAME, such as "owner/name").`);
    this.value = value;
  }
}
