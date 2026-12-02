/**
 * A package in the output of `pnpm licenses list --json`: all versions of a
 * package that share the same license.
 */
export interface LicensesReportEntry {
  /**
   * Further fields of pnpm, such as `paths`, `homepage` or `description`.
   */
  [key: string]: unknown;

  /**
   * The package name.
   */
  name: string;

  /**
   * The installed versions with this license.
   */
  versions: string[];

  /**
   * The license as pnpm reads it from the package, such as `MIT`,
   * `(MIT OR CC0-1.0)` or `Unknown`.
   */
  license: string;
}

/**
 * The output of `pnpm licenses list --json`: the packages grouped by license.
 */
export type LicensesReport = Record<string, LicensesReportEntry[]>;

/**
 * The options for running `pnpm licenses list`.
 */
export interface PnpmLicensesListOptions {
  /**
   * The directory to run pnpm in.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * The pnpm filters that select the workspaces, such as `./packages/*` or
   * `@scope/*`. Each filter must match at least one workspace.
   *
   * Without filters, pnpm runs without `--filter` in `cwd`.
   *
   * @default []
   */
  filters?: readonly string[];

  /**
   * Whether to list only production dependencies.
   *
   * @default true
   */
  prod?: boolean;
}

/**
 * The details of a failed pnpm command.
 */
export interface PnpmErrorDetails {
  /**
   * The pnpm arguments.
   */
  args: readonly string[];

  /**
   * The exit code, or `undefined` if pnpm did not exit on its own.
   */
  exitCode?: number | undefined;

  /**
   * The trimmed standard error output.
   */
  stderr?: string;

  /**
   * The original error.
   */
  cause?: unknown;
}

/**
 * A package that is allowed regardless of its license.
 */
export interface LicenseException {
  /**
   * The package name.
   */
  name: string;

  /**
   * The semver range of the allowed versions, such as `^1.2.0` or `*`.
   * Prereleases are included.
   */
  range: string;

  /**
   * Why the package is allowed.
   */
  reason: string;
}

/**
 * The options of the license check.
 */
export interface LicenseCheckOptions {
  /**
   * The allowed licenses as SPDX identifiers, such as `MIT` or `Apache-2.0`.
   * An identifier with an exception, such as
   * `GPL-2.0-only WITH Classpath-exception-2.0`, allows exactly this
   * combination. `AND` and `OR` are not allowed here.
   */
  allow: readonly string[];

  /**
   * Packages that are allowed regardless of their license.
   *
   * @default []
   */
  exceptions?: readonly LicenseException[];
}

/**
 * How the license of a package was judged.
 *
 * - `allowed`: the license satisfies the allowed licenses.
 * - `excepted`: the license does not, but an exception allows the package.
 * - `violation`: the license does not, and no exception allows the package.
 */
export type PackageStatus = 'allowed' | 'excepted' | 'violation';

/**
 * Why the license of a package does not satisfy the allowed licenses.
 *
 * - `unknown`: pnpm found no license, for example without installed modules.
 * - `invalid`: the license is not a valid SPDX expression, such as
 *   `UNLICENSED` or `SEE LICENSE IN LICENSE.md`.
 * - `not-allowed`: the license is valid, but not allowed.
 */
export type ViolationReason = 'unknown' | 'invalid' | 'not-allowed';

/**
 * A checked version of a package.
 */
export interface CheckedPackage {
  /**
   * The package name.
   */
  name: string;

  /**
   * The installed version.
   */
  version: string;

  /**
   * The license as reported by pnpm.
   */
  license: string;

  /**
   * How the license was judged.
   */
  status: PackageStatus;

  /**
   * Why the license does not satisfy the allowed licenses; only for packages
   * that are `excepted` or a `violation`.
   */
  reason?: ViolationReason;

  /**
   * The exception that allows the package; only for `excepted` packages.
   */
  exception?: LicenseException;
}

/**
 * A package version whose license is not allowed.
 */
export interface Violation extends Omit<CheckedPackage, 'status' | 'reason' | 'exception'> {
  /**
   * Why the license does not satisfy the allowed licenses.
   */
  reason: ViolationReason;
}

/**
 * Why an exception is stale.
 *
 * - `unmatched`: no checked package matches it.
 * - `unnecessary`: it matches only packages whose licenses are allowed.
 */
export type StaleExceptionReason = 'unmatched' | 'unnecessary';

/**
 * An exception that no longer serves its purpose.
 */
export interface StaleException {
  /**
   * The exception.
   */
  exception: LicenseException;

  /**
   * Why it is stale.
   */
  reason: StaleExceptionReason;
}

/**
 * The result of a license check.
 */
export interface LicenseCheckResult {
  /**
   * Whether there are neither violations nor stale exceptions.
   */
  passed: boolean;

  /**
   * All checked package versions, sorted by name and version.
   */
  packages: CheckedPackage[];

  /**
   * The package versions whose licenses are not allowed.
   */
  violations: Violation[];

  /**
   * The exceptions that match no package or only allowed ones.
   */
  staleExceptions: StaleException[];

  /**
   * The number of checked package versions per license, sorted by count in
   * descending order and then by license.
   */
  summary: Record<string, number>;

  /**
   * The number of package versions without a license (`Unknown`).
   * A high number usually means that the modules are not installed.
   */
  unknown: number;
}

/**
 * The content of a configuration file: the options of the license check and
 * the pnpm filters that select the workspaces.
 */
export interface LicenseCheckConfig extends LicenseCheckOptions {
  /**
   * The pnpm filters that select the workspaces, as for
   * `pnpmLicensesList()`.
   *
   * @default []
   */
  filters?: readonly string[];
}

/**
 * The options for loading a configuration file.
 */
export interface LoadConfigOptions {
  /**
   * The directory to search for a configuration file, and the base of a
   * relative `file`.
   *
   * @default process.cwd()
   */
  cwd?: string;

  /**
   * The path of a YAML configuration file to load instead of searching for
   * one, relative to `cwd`.
   */
  file?: string;
}

/**
 * A loaded configuration file.
 */
export interface LoadedConfig {
  /**
   * The validated configuration with defaults.
   */
  config: Required<LicenseCheckConfig>;

  /**
   * The path of the configuration file relative to `cwd`, such as
   * `./pnpm-license-check.config.yml`.
   */
  path: string;
}

/**
 * The details of a configuration error.
 */
export interface ConfigErrorDetails {
  /**
   * The path of the configuration file relative to the working directory.
   */
  path: string;

  /**
   * The error that caused the configuration error, if any.
   */
  cause?: unknown;
}
