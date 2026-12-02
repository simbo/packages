import { compareBuild, satisfies, valid } from 'semver';
import spdxSatisfies from 'spdx-satisfies';

import { validateOptions } from './options-schema.js';
import type {
  CheckedPackage,
  LicenseCheckOptions,
  LicenseCheckResult,
  LicenseException,
  LicensesReport,
  StaleException,
  Violation,
  ViolationReason,
} from './pnpm-license-check.types.js';

/**
 * The license that pnpm reports for packages without license information.
 */
const UNKNOWN_LICENSE = 'Unknown';

/**
 * Checks the licenses of a pnpm licenses report against the allowed licenses
 * and exceptions.
 *
 * Every version of every package is checked by the `license` field that pnpm
 * reports, not by the key it is grouped under. `OR` expressions need one
 * allowed alternative, `AND` expressions need all parts to be allowed.
 * Licenses that are not valid SPDX expressions, such as `Unknown`, `UNLICENSED`
 * or `SEE LICENSE IN LICENSE.md`, are violations.
 *
 * @param report - The report of `pnpm licenses list --json`.
 * @param options - The allowed licenses and exceptions.
 * @returns The result with all violations and stale exceptions.
 * @throws {ValidationError} If the options are invalid.
 */
export function checkLicenses(report: LicensesReport, options: LicenseCheckOptions): LicenseCheckResult {
  const { allow, exceptions } = validateOptions(options);
  const used = new Set<LicenseException>();

  const packages: CheckedPackage[] = [];
  for (const { name, version, license } of listPackages(report)) {
    const reason = findViolationReason(license, allow);
    if (reason === undefined) {
      packages.push({ name, version, license, status: 'allowed' });
      continue;
    }
    const matching = exceptions.filter(candidate => matchesException(candidate, name, version));
    for (const candidate of matching) used.add(candidate);
    const exception = matching.at(0);
    packages.push(
      exception === undefined
        ? { name, version, license, status: 'violation', reason }
        : { name, version, license, status: 'excepted', reason, exception },
    );
  }

  const violations: Violation[] = packages
    .filter(({ status }) => status === 'violation')
    .map(({ name, version, license, reason }) => ({ name, version, license, reason: reason as ViolationReason }));

  const staleExceptions: StaleException[] = exceptions
    .filter(exception => !used.has(exception))
    .map(exception => ({
      exception,
      reason: packages.some(({ name, version }) => matchesException(exception, name, version))
        ? 'unnecessary'
        : 'unmatched',
    }));

  return {
    passed: violations.length === 0 && staleExceptions.length === 0,
    packages,
    violations,
    staleExceptions,
    summary: summarize(packages),
    unknown: packages.filter(({ license }) => license === UNKNOWN_LICENSE).length,
  };
}

/**
 * Lists every version of every package in a report once, sorted by name and
 * version.
 *
 * @param report - The report of `pnpm licenses list --json`.
 * @returns The package versions with their licenses.
 */
function listPackages(report: LicensesReport): { name: string; version: string; license: string }[] {
  const packages = new Map<string, { name: string; version: string; license: string }>();
  for (const entries of Object.values(report)) {
    for (const { name, versions, license } of entries) {
      for (const version of versions) {
        packages.set(`${name}@${version}`, { name, version, license });
      }
    }
  }
  return [...packages.values()].toSorted(
    (a, b) => a.name.localeCompare(b.name) || compareVersions(a.version, b.version),
  );
}

/**
 * Compares two versions by semver precedence, or as strings if one is not a
 * valid semver version, such as `file:deps/a`.
 *
 * @param a - The first version.
 * @param b - The second version.
 * @returns A negative number if `a` comes first, a positive one if `b` does, or 0.
 */
function compareVersions(a: string, b: string): number {
  return valid(a) === null || valid(b) === null ? a.localeCompare(b) : compareBuild(a, b);
}

/**
 * Finds why a license does not satisfy the allowed licenses.
 *
 * @param license - The license as reported by pnpm.
 * @param allow - The allowed licenses.
 * @returns The reason, or `undefined` if the license is allowed.
 */
function findViolationReason(license: string, allow: readonly string[]): ViolationReason | undefined {
  if (license === UNKNOWN_LICENSE) return 'unknown';
  try {
    return spdxSatisfies(license, allow) ? undefined : 'not-allowed';
  } catch {
    return 'invalid';
  }
}

/**
 * Whether an exception matches a package version. Prereleases are included in
 * the range; versions that are not valid semver versions never match.
 *
 * @param exception - The exception.
 * @param name - The package name.
 * @param version - The package version.
 * @returns `true` if the exception matches.
 */
function matchesException(exception: LicenseException, name: string, version: string): boolean {
  return exception.name === name && satisfies(version, exception.range, { includePrerelease: true });
}

/**
 * Counts the package versions per license.
 *
 * @param packages - The checked package versions.
 * @returns The counts, sorted by count in descending order and then by license.
 */
function summarize(packages: readonly CheckedPackage[]): Record<string, number> {
  const counts = new Map<string, number>();
  for (const { license } of packages) {
    counts.set(license, (counts.get(license) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].toSorted(([a, x], [b, y]) => y - x || a.localeCompare(b)));
}
