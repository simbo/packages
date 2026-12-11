import type { UnsupportedPlatformErrorDetails } from './github-actions-tool-install.types.js';

/**
 * An error thrown when a platform table has no entry for a runner.
 */
export class UnsupportedPlatformError extends Error {
  public override readonly name = 'UnsupportedPlatformError';

  /**
   * The key that was looked up, `<platform>_<arch>`.
   */
  public readonly key: string;

  /**
   * The keys of the table.
   */
  public readonly supported: readonly string[];

  /**
   * Creates an error for a platform without an entry.
   *
   * @param details - The key and the supported keys.
   */
  public constructor(details: UnsupportedPlatformErrorDetails) {
    const supported = details.supported.length > 0 ? details.supported.join(', ') : 'none';
    super(`Unsupported platform ${details.key} (supported: ${supported}).`);
    this.key = details.key;
    this.supported = details.supported;
  }
}
