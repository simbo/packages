import type {
  CompatData as BrowserCompatData,
  CompatStatement,
  SimpleSupportStatement,
} from '@mdn/browser-compat-data';
import semver from 'semver';

import { importDependency, OWN_DEPENDENCIES, resolveDependency } from './dependencies.js';
import type { DependencyContext } from './internal.types.js';
import type { BaselineStatus, CompatData, WebFeatures } from './platform-check.types.js';

/**
 * The months after which a Baseline Newly Available feature becomes Baseline
 * Widely Available.
 */
const WIDELY_AVAILABLE_MONTHS = 30;

/**
 * Parses a Baseline date, counting ranged dates such as `≤2020-03-24` as
 * their upper bound.
 *
 * @param value - The date as `YYYY-MM-DD`, optionally prefixed with `≤`.
 * @returns The date, or `undefined`.
 */
function parseBaselineDate(value: string | undefined): Date | undefined {
  return value === undefined ? undefined : new Date(`${value.replace(/^≤/u, '')}T00:00:00Z`);
}

/**
 * Checks whether a Baseline status means Widely Available on a date.
 *
 * @param status - The Baseline status.
 * @param date - The date.
 * @returns `true` if the feature is widely available on the date.
 */
function isWidelyAvailableOn(status: BaselineStatus, date: Date): boolean {
  const high = parseBaselineDate(status.baseline_high_date);
  if (high !== undefined) return high <= date;
  const low = parseBaselineDate(status.baseline_low_date);
  if (low === undefined) return false;
  const widely = new Date(low);
  widely.setUTCMonth(widely.getUTCMonth() + WIDELY_AVAILABLE_MONTHS);
  return widely <= date;
}

/**
 * Creates the compatibility checks from browser-compat-data and web-features.
 *
 * @param browserCompatData - The data of `@mdn/browser-compat-data`.
 * @param features - The `features` of `web-features`.
 * @param date - The date to check Baseline Widely Available against.
 * @returns The compatibility checks.
 */
export function createCompatData(browserCompatData: BrowserCompatData, features: WebFeatures, date: Date): CompatData {
  // web-features states the Baseline status of each browser-compat-data key.
  const statusByKey = new Map<string, BaselineStatus>();
  for (const feature of Object.values(features)) {
    if (feature.kind !== 'feature') continue;
    const statuses = Object.entries(feature.status?.by_compat_key ?? {});
    for (const [key, status] of statuses) {
      statusByKey.set(key, status);
    }
  }

  const getCompatStatement = (key: string): CompatStatement | undefined => {
    let node: unknown = browserCompatData;
    for (const part of key.split('.')) {
      node = (node as Partial<Record<string, unknown>> | undefined)?.[part];
    }
    return (node as { __compat?: CompatStatement } | undefined)?.__compat;
  };

  return {
    isKnown: (key: string): boolean => statusByKey.has(key) && getCompatStatement(key)?.support.nodejs !== undefined,
    isWidelyAvailable: (key: string): boolean => {
      const status = statusByKey.get(key);
      return status !== undefined && isWidelyAvailableOn(status, date);
    },
    isSupportedByNode: (key: string, version: string): boolean => {
      const support = getCompatStatement(key)?.support.nodejs;
      return [support ?? []].flat().some(statement => isSupportedBy(statement, version));
    },
  };
}

/**
 * Checks whether a support statement covers a version without flags, prefixes
 * or partial implementations.
 *
 * @param statement - The support statement.
 * @param version - The version to check.
 * @returns `true` if the version is supported.
 */
function isSupportedBy(statement: SimpleSupportStatement, version: string): boolean {
  const { version_added: added } = statement;
  if (
    typeof added !== 'string' ||
    statement.version_removed !== undefined ||
    statement.flags !== undefined ||
    statement.prefix !== undefined ||
    statement.alternative_name !== undefined ||
    statement.partial_implementation
  ) {
    return false;
  }
  // Ranged versions such as `≤18` count as their upper bound.
  const addedVersion = semver.coerce(added.replace(/^≤/u, ''));
  return addedVersion !== null && semver.gte(version, addedVersion);
}

/**
 * Loads the compatibility checks from the installed `@mdn/browser-compat-data`
 * and `web-features`, from this library or from the repository root.
 *
 * @param date - The date to check Baseline Widely Available against.
 * @param context - Where to load the data packages from.
 * @returns The compatibility checks.
 * @throws {MissingDependencyError} If a data package cannot be found.
 * @throws {UnsupportedDependencyError} If the repository provides an unsupported version.
 */
export async function loadCompatData(date: Date, context: DependencyContext = OWN_DEPENDENCIES): Promise<CompatData> {
  const [browserCompatData, webFeatures] = await Promise.all([
    resolveDependency('@mdn/browser-compat-data', context).then(async dependency =>
      importDependency<{ default: BrowserCompatData }>(dependency, true),
    ),
    resolveDependency('web-features', context).then(async dependency =>
      importDependency<{ features: WebFeatures }>(dependency),
    ),
  ]);
  return createCompatData(browserCompatData.default, webFeatures.features, date);
}
