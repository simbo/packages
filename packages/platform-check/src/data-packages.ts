import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { findUpPackage } from '@simbo/find-up-package';

import type { DataPackage, FetchFn, Finding } from './platform-check.types.js';

const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * Reads the name and version of the package that contains a file.
 *
 * @param file - An absolute file path inside the package.
 * @returns The name and version, or `undefined` if there is no package.
 */
async function readPackageOf(file: string): Promise<{ name: string; version: string } | undefined> {
  const found = await findUpPackage({ workingDir: dirname(file) });
  const { name, version } = found?.packageJson ?? {};
  return name === undefined || version === undefined ? undefined : { name, version };
}

/**
 * Checks whether a file lies in a `node_modules` folder of a directory or of
 * one of its parents, as Node.js resolves it without `NODE_PATH`. Package
 * managers such as pnpm set `NODE_PATH` for scripts, which would otherwise
 * find packages that the directory does not depend on.
 *
 * @param file - The absolute file path.
 * @param directory - The absolute directory.
 * @returns `true` if the file lies in a `node_modules` folder of the directory or a parent.
 */
function isInNodeModulesOf(file: string, directory: string): boolean {
  for (let current = directory; ; current = dirname(current)) {
    if (file.startsWith(join(current, 'node_modules') + sep)) return true;
    if (dirname(current) === current) return false;
  }
}

/**
 * Finds the installed versions of the data packages that this library uses:
 * `web-features` and `@mdn/browser-compat-data`.
 *
 * @returns The names and installed versions.
 * @throws {Error} If a package cannot be found.
 */
export async function findOwnDataPackages(): Promise<{ name: string; version: string }[]> {
  return Promise.all(
    ['web-features', '@mdn/browser-compat-data'].map(async name => {
      const found = await readPackageOf(fileURLToPath(import.meta.resolve(name)));
      if (!found) throw new Error(`Cannot find the installed package ${name}`);
      return found;
    }),
  );
}

/**
 * Finds the installed versions of the Browserslist data packages,
 * `caniuse-lite` and `baseline-browser-mapping`, through the `browserslist`
 * that each directory resolves.
 *
 * @param directories - Absolute directories with a `package.json`.
 * @returns The distinct names and versions, sorted.
 */
export async function findBrowserslistDataPackages(
  directories: string[],
): Promise<{ name: string; version: string }[]> {
  const files = new Set<string>();
  for (const directory of directories) {
    try {
      const browserslist = createRequire(join(directory, 'package.json')).resolve('browserslist');
      if (!isInNodeModulesOf(browserslist, directory)) continue;
      const require = createRequire(browserslist);
      for (const name of ['caniuse-lite', 'baseline-browser-mapping']) {
        files.add(require.resolve(name));
      }
    } catch {
      // A directory without browserslist has nothing to report.
    }
  }
  const found = await Promise.all([...files].map(async file => readPackageOf(file)));
  const unique = new Map(
    found.filter(value => value !== undefined).map(value => [`${value.name}@${value.version}`, value]),
  );
  return [...unique.values()].toSorted(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, 'en', { numeric: true }),
  );
}

/**
 * Looks up the publish date of an installed version and the latest version on
 * the npm registry.
 *
 * @param name - The package name.
 * @param installed - The installed version.
 * @param fetchFn - The function to fetch the registry data with.
 * @returns The version information.
 * @throws {Error} If the registry data cannot be fetched.
 */
export async function fetchDataPackage(
  name: string,
  installed: string,
  fetchFn: FetchFn = globalThis.fetch,
): Promise<DataPackage> {
  const response = await fetchFn(`https://registry.npmjs.org/${name.replace('/', '%2F')}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${name} from the npm registry: ${response.status} ${response.statusText}`);
  }
  const { time = {}, 'dist-tags': distTags = {} } = (await response.json()) as {
    time?: Partial<Record<string, string>>;
    'dist-tags'?: Partial<Record<string, string>>;
  };
  return { name, installed, latest: distTags.latest ?? installed, published: time[installed] ?? '' };
}

/**
 * Checks whether an installed data package is outdated: a newer version
 * exists and the installed one is older than the maximum age.
 *
 * @param data - The version information.
 * @param date - The date to check against.
 * @param maxAge - The maximum age in days.
 * @returns The findings.
 */
export function checkDataPackage(data: DataPackage, date: Date, maxAge: number): Finding[] {
  const age = Math.floor((date.getTime() - new Date(data.published).getTime()) / MILLISECONDS_PER_DAY);
  if (data.installed === data.latest || !(age > maxAge)) return [];
  return [
    {
      check: 'data',
      subject: data.name,
      change: 'update',
      message: `${data.name} ${data.installed} is ${age} days old; update to ${data.latest}`,
    },
  ];
}
