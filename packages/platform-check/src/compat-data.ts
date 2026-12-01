import type {
  CompatData as BrowserCompatData,
  CompatStatement,
  SimpleSupportStatement,
} from '@mdn/browser-compat-data';
import semver from 'semver';

import type { CompatData, WebFeatures } from './platform-check.types.js';

/**
 * Creates the compatibility checks from browser-compat-data and web-features.
 *
 * @param browserCompatData - The data of `@mdn/browser-compat-data`.
 * @param features - The `features` of `web-features`.
 * @returns The compatibility checks.
 */
export function createCompatData(browserCompatData: BrowserCompatData, features: WebFeatures): CompatData {
  // web-features states the Baseline status of each browser-compat-data key.
  const baselineByKey = new Map<string, boolean | string>();
  for (const feature of Object.values(features)) {
    if (feature.kind !== 'feature') continue;
    const statuses = Object.entries(feature.status?.by_compat_key ?? {});
    for (const [key, { baseline }] of statuses) {
      baselineByKey.set(key, baseline);
    }
  }

  const getCompatStatement = (key: string): CompatStatement => {
    let node: unknown = browserCompatData;
    for (const part of key.split('.')) {
      node = (node as Record<string, unknown> | undefined)?.[part];
    }
    const statement = (node as { __compat?: CompatStatement } | undefined)?.__compat;
    if (!statement) {
      throw new Error(`Unknown browser-compat-data key: ${key}`);
    }
    return statement;
  };

  return {
    isWidelyAvailable: (key: string): boolean => {
      const baseline = baselineByKey.get(key);
      if (baseline === undefined) {
        throw new Error(`web-features has no Baseline status for: ${key}`);
      }
      return baseline === 'high';
    },
    isSupportedByNode: (key: string, version: string): boolean => {
      const support = getCompatStatement(key).support.nodejs;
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
 * and `web-features`.
 *
 * @returns The compatibility checks.
 */
export async function loadCompatData(): Promise<CompatData> {
  const [{ default: browserCompatData }, webFeatures] = await Promise.all([
    import('@mdn/browser-compat-data', { with: { type: 'json' } }),
    import('web-features') as Promise<{ features: WebFeatures }>,
  ]);
  return createCompatData(browserCompatData, webFeatures.features);
}
