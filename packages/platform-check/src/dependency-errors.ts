import type { MissingDependencyErrorDetails, UnsupportedDependencyErrorDetails } from './platform-check.types.js';

/**
 * An error thrown when a package that the check loads cannot be found.
 */
export class MissingDependencyError extends Error {
  /**
   * The package name, such as `typescript`.
   */
  public readonly packageName: string;

  /**
   * The range that the check supports, such as `^6`.
   */
  public readonly range: string;

  /**
   * The directory that the package was resolved from.
   */
  public readonly directory: string;

  /**
   * What the check needs the package for, such as `browser targets`.
   */
  public readonly purpose: string | undefined;

  /**
   * Creates an error for a missing package.
   *
   * @param details - The package, the supported range, the directory and the purpose.
   * @param repository - Whether the package was resolved from the repository root.
   */
  public constructor(details: MissingDependencyErrorDetails, repository: boolean) {
    const { packageName, range, directory, purpose } = details;
    const need = purpose === undefined ? '' : `, which the check needs for ${purpose}`;
    const hint = repository
      ? `Add ${packageName}@${range} as a devDependency of the repository root.`
      : `Install ${packageName}@${range} alongside @simbo/platform-check.`;
    super(`Cannot find ${packageName} from ${directory}${need}. ${hint}`);
    this.name = 'MissingDependencyError';
    this.packageName = packageName;
    this.range = range;
    this.directory = directory;
    this.purpose = purpose;
  }
}

/**
 * An error thrown when the repository provides a version of a package that
 * the check does not support, such as with a different data format.
 */
export class UnsupportedDependencyError extends Error {
  /**
   * The package name, such as `typescript`.
   */
  public readonly packageName: string;

  /**
   * The range that the check supports, such as `^6`.
   */
  public readonly range: string;

  /**
   * The directory that the package was resolved from.
   */
  public readonly directory: string;

  /**
   * The installed version.
   */
  public readonly version: string;

  /**
   * Creates an error for an unsupported version.
   *
   * @param details - The package, the supported range, the directory and the installed version.
   */
  public constructor(details: UnsupportedDependencyErrorDetails) {
    const { packageName, range, directory, version } = details;
    super(
      `${packageName} ${version} from ${directory} is outside the supported range ${range}. Add ${packageName}@${range} as a devDependency of the repository root.`,
    );
    this.name = 'UnsupportedDependencyError';
    this.packageName = packageName;
    this.range = range;
    this.directory = directory;
    this.version = version;
  }
}
