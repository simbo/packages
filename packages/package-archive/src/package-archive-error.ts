import type { DependencyField, IdentityField, IdentitySubject } from './package-archive.types.js';

/**
 * The base class of the errors of `@simbo/package-archive`.
 */
export class PackageArchiveError extends Error {
  public override readonly name: string = 'PackageArchiveError';
}

/**
 * An error thrown when `SHA256SUMS` cannot be read, is not in the format of
 * `sha256sum`, or does not list exactly one archive `<file>.tgz` without
 * directory.
 */
export class ChecksumsFormatError extends PackageArchiveError {
  public override readonly name = 'ChecksumsFormatError';

  /**
   * The absolute path of `SHA256SUMS`.
   */
  public readonly path: string;

  /**
   * Creates an error for a `SHA256SUMS` file.
   *
   * @param message - The error message, including the path.
   * @param path - The absolute path of `SHA256SUMS`.
   * @param cause - The error that caused it, if any.
   */
  public constructor(message: string, path: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.path = path;
  }
}

/**
 * An error thrown when the digest of an archive differs from `SHA256SUMS`.
 */
export class ChecksumMismatchError extends PackageArchiveError {
  public override readonly name = 'ChecksumMismatchError';

  /**
   * The absolute path of the archive.
   */
  public readonly archive: string;

  /**
   * The digest that `SHA256SUMS` lists.
   */
  public readonly expected: string;

  /**
   * The digest of the archive.
   */
  public readonly actual: string;

  /**
   * Creates an error for a checksum mismatch.
   *
   * @param archive - The absolute path of the archive.
   * @param expected - The digest that `SHA256SUMS` lists.
   * @param actual - The digest of the archive.
   */
  public constructor(archive: string, expected: string, actual: string) {
    super(`Checksum mismatch: ${archive} has the SHA-256 digest ${actual}, but SHA256SUMS lists ${expected}.`);
    this.archive = archive;
    this.expected = expected;
    this.actual = actual;
  }
}

/**
 * An error thrown when an archive or a workspace is not the expected package.
 */
export class IdentityMismatchError extends PackageArchiveError {
  public override readonly name = 'IdentityMismatchError';

  /**
   * Whether the archive or the workspace does not match.
   */
  public readonly subject: IdentitySubject;

  /**
   * What does not match.
   */
  public readonly field: IdentityField;

  /**
   * The expected value.
   */
  public readonly expected: string;

  /**
   * The actual value, or `undefined` if it is missing.
   */
  public readonly actual: unknown;

  /**
   * Creates an error for an identity mismatch.
   *
   * @param subject - Whether the archive or the workspace does not match.
   * @param field - What does not match.
   * @param expected - The expected value.
   * @param actual - The actual value.
   */
  public constructor(subject: IdentitySubject, field: IdentityField, expected: string, actual: unknown) {
    const found = typeof actual === 'string' ? `"${actual}"` : String(actual);
    super(
      field === 'archive'
        ? `Identity mismatch: SHA256SUMS lists ${found}, expected "${expected}".`
        : `Identity mismatch: the ${subject} has the ${field} ${found}, expected "${expected}".`,
    );
    this.subject = subject;
    this.field = field;
    this.expected = expected;
    this.actual = actual;
  }
}

/**
 * An error thrown when the manifest in an archive has a `workspace:` range,
 * which only resolves inside the monorepo it was packed from.
 */
export class WorkspaceRangeError extends PackageArchiveError {
  public override readonly name = 'WorkspaceRangeError';

  /**
   * The dependency field.
   */
  public readonly field: DependencyField;

  /**
   * The dependency.
   */
  public readonly dependency: string;

  /**
   * The range, such as `workspace:*`.
   */
  public readonly range: string;

  /**
   * Creates an error for a `workspace:` range.
   *
   * @param field - The dependency field.
   * @param dependency - The dependency.
   * @param range - The range.
   */
  public constructor(field: DependencyField, dependency: string, range: string) {
    super(
      `Unresolved workspace range: the archive has "${dependency}": "${range}" in ${field}. Pack the package with pnpm pack, which replaces workspace ranges.`,
    );
    this.field = field;
    this.dependency = dependency;
    this.range = range;
  }
}

/**
 * An error thrown when no workspace of the monorepo has the package name.
 */
export class WorkspaceNotFoundError extends PackageArchiveError {
  public override readonly name = 'WorkspaceNotFoundError';

  /**
   * The package name.
   */
  public readonly packageName: string;

  /**
   * Creates an error for a missing workspace.
   *
   * @param packageName - The package name.
   * @param cause - The error of the workspace search.
   */
  public constructor(packageName: string, cause: unknown) {
    super(`No workspace found for "${packageName}": ${cause instanceof Error ? cause.message : String(cause)}`, {
      cause,
    });
    this.packageName = packageName;
  }
}

/**
 * An error thrown when an archive cannot be read or has no valid
 * `package/package.json`.
 */
export class ArchiveReadError extends PackageArchiveError {
  public override readonly name = 'ArchiveReadError';

  /**
   * The absolute path of the archive.
   */
  public readonly archive: string;

  /**
   * Creates an error for an archive that cannot be read.
   *
   * @param message - The error message, including the path.
   * @param archive - The absolute path of the archive.
   * @param cause - The error that caused it, if any.
   */
  public constructor(message: string, archive: string, cause?: unknown) {
    super(message, cause === undefined ? undefined : { cause });
    this.archive = archive;
  }
}
