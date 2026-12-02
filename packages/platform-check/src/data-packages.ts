import { access, readFile, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { findUpPackage } from '@simbo/find-up-package';
import semver from 'semver';

import type { DataPackage, FetchFn, Finding, InstalledPackage, RegistryPackage } from './platform-check.types.js';

const MILLISECONDS_PER_DAY = 86_400_000;

const FETCH_TIMEOUT = 30_000;

const OWN_DATA_PACKAGES = ['web-features', '@mdn/browser-compat-data'];

const BROWSERSLIST_DATA_PACKAGES = ['caniuse-lite', 'baseline-browser-mapping'];

/**
 * Reads the manifest of the package that contains a file.
 *
 * @param file - An absolute file path inside the package.
 * @returns The manifest, or `undefined` if there is no package.
 */
async function readManifestOf(file: string): Promise<Record<string, unknown> | undefined> {
  return (await findUpPackage({ workingDir: dirname(file) }))?.packageJson;
}

/**
 * Reads the range of a dependency from a manifest.
 *
 * @param manifest - The manifest of the dependent.
 * @param name - The dependency name.
 * @returns The range, or `*` if the manifest does not declare it.
 */
function getRange(manifest: Record<string, unknown> | undefined, name: string): string {
  const range = (manifest?.dependencies as Partial<Record<string, unknown>> | undefined)?.[name];
  return typeof range === 'string' ? range : '*';
}

/**
 * Describes the installed version of a package that a file belongs to.
 *
 * @param file - An absolute file path inside the package.
 * @param dependent - The manifest of the dependent.
 * @returns The installed package, or `undefined` if it has no name or version.
 */
async function describeInstalled(
  file: string,
  dependent: Record<string, unknown> | undefined,
): Promise<InstalledPackage | undefined> {
  const manifest = await readManifestOf(file);
  const { name, version } = manifest ?? {};
  if (typeof name !== 'string' || typeof version !== 'string') return undefined;
  const dependentName = typeof dependent?.name === 'string' ? dependent.name : 'unknown';
  return { name, version, range: getRange(dependent, name), dependent: dependentName };
}

/**
 * Finds the installed versions of the data packages that this library uses:
 * `web-features` and `@mdn/browser-compat-data`.
 *
 * @returns The installed packages.
 * @throws {Error} If a package cannot be found.
 */
export async function findOwnDataPackages(): Promise<InstalledPackage[]> {
  const own = await readManifestOf(fileURLToPath(import.meta.url));
  return Promise.all(
    OWN_DATA_PACKAGES.map(async name => {
      const found = await describeInstalled(fileURLToPath(import.meta.resolve(name)), own);
      if (!found) throw new Error(`Cannot find the installed package ${name}`);
      return found;
    }),
  );
}

/**
 * Finds the `browserslist` package that a directory resolves through its own
 * `node_modules` folders and those of its parents. Unlike `require.resolve`,
 * this ignores `NODE_PATH`, which package managers such as pnpm set for
 * scripts to a folder with all hoisted packages.
 *
 * @param directory - An absolute directory.
 * @returns The real path of the `browserslist` package, or `undefined`.
 */
async function findBrowserslist(directory: string): Promise<string | undefined> {
  let current: string;
  try {
    current = await realpath(directory);
  } catch {
    return undefined;
  }
  for (;;) {
    const candidate = join(current, 'node_modules', 'browserslist');
    try {
      await access(join(candidate, 'package.json'));
      return await realpath(candidate);
    } catch {
      // Not in this folder; continue with the parent.
    }
    if (dirname(current) === current) return undefined;
    current = dirname(current);
  }
}

/**
 * Finds the installed versions of the Browserslist data packages,
 * `caniuse-lite` and `baseline-browser-mapping`, through the `browserslist`
 * that each directory resolves.
 *
 * @param directories - Absolute directories with a `package.json`.
 * @returns The distinct installed packages, sorted.
 */
export async function findBrowserslistDataPackages(directories: string[]): Promise<InstalledPackage[]> {
  const browserslists = new Set(
    (await Promise.all(directories.map(async directory => findBrowserslist(directory)))).filter(
      path => path !== undefined,
    ),
  );
  const found = await Promise.all(
    [...browserslists].map(async browserslist => {
      const manifestPath = join(browserslist, 'package.json');
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, unknown>;
      const require = createRequire(manifestPath);
      return Promise.all(
        BROWSERSLIST_DATA_PACKAGES.map(async name => {
          try {
            return await describeInstalled(require.resolve(name), manifest);
          } catch {
            // Older versions of browserslist do not depend on all data packages.
            return;
          }
        }),
      );
    }),
  );
  const unique = new Map(
    found
      .flat()
      .filter(value => value !== undefined)
      .map(value => [`${value.name}@${value.version}@${value.range}`, value]),
  );
  return [...unique.values()].toSorted(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, 'en', { numeric: true }),
  );
}

/**
 * Fetches the versions, publish dates and the latest version of a package
 * from the npm registry.
 *
 * @param name - The package name.
 * @param fetchFn - The function to fetch the registry data with.
 * @returns The registry data.
 * @throws {Error} If the registry data cannot be fetched.
 */
export async function fetchRegistryPackage(
  name: string,
  fetchFn: FetchFn = globalThis.fetch,
): Promise<RegistryPackage> {
  const response = await fetchFn(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch ${name} from the npm registry: ${response.status} ${response.statusText}`);
  }
  const document = (await response.json()) as {
    versions?: Partial<Record<string, unknown>>;
    time?: Partial<Record<string, string>>;
    'dist-tags'?: Partial<Record<string, string>>;
  };
  return {
    versions: Object.keys(document.versions ?? {}),
    time: document.time ?? {},
    latest: document['dist-tags']?.latest,
  };
}

/**
 * Combines an installed package with its registry data.
 *
 * @param installed - The installed package.
 * @param registry - The registry data of the package.
 * @returns The version information.
 */
export function describeDataPackage(installed: InstalledPackage, registry: RegistryPackage): DataPackage {
  const { name, version, range, dependent } = installed;
  const stable = registry.versions.filter(value => semver.prerelease(value) === null);
  const latestInRange = semver.maxSatisfying(stable, range) ?? version;
  const latest = registry.latest ?? latestInRange;
  return {
    name,
    dependent,
    range,
    installed: version,
    published: registry.time[version] ?? '',
    latestInRange: semver.gt(version, latestInRange) ? version : latestInRange,
    latest,
    latestPublished: registry.time[latest] ?? '',
  };
}

/**
 * Calculates the age of a publish date in whole days.
 *
 * @param published - The publish date as an ISO date string.
 * @param date - The date to calculate the age at.
 * @returns The age in days, `NaN` if the publish date is unknown.
 */
function getAge(published: string, date: Date): number {
  return Math.floor((date.getTime() - new Date(published).getTime()) / MILLISECONDS_PER_DAY);
}

/**
 * Checks whether an installed data package is outdated:
 *
 * - a newer version within the range exists, and the installed one is older
 *   than the maximum age, which a lockfile update resolves;
 * - a version outside the range has been the latest for longer than the
 *   maximum age, which an update of the dependent resolves.
 *
 * @param data - The version information.
 * @param date - The date to check against.
 * @param maxAge - The maximum age in days.
 * @returns The findings.
 */
export function checkDataPackage(data: DataPackage, date: Date, maxAge: number): Finding[] {
  const findings: Finding[] = [];
  const age = getAge(data.published, date);
  if (data.installed !== data.latestInRange && age > maxAge) {
    findings.push({
      check: 'data',
      subject: data.name,
      change: 'update',
      message: `${data.name} ${data.installed} is ${age} days old; update to ${data.latestInRange}`,
    });
  }
  const latestAge = getAge(data.latestPublished, date);
  if (!semver.satisfies(data.latest, data.range) && semver.gt(data.latest, data.latestInRange) && latestAge > maxAge) {
    findings.push({
      check: 'data',
      subject: data.dependent,
      change: 'update',
      message: `${data.dependent} requires ${data.name} ${data.range}, but ${data.latest} is ${latestAge} days old; update ${data.dependent}`,
    });
  }
  return findings;
}
