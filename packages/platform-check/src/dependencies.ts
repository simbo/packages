import { access, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { findUpPackage } from '@simbo/find-up-package';
import semver from 'semver';

import { MissingDependencyError, UnsupportedDependencyError } from './dependency-errors.js';
import type { DataDependencies, DependencyContext, ResolvedDependency } from './internal.types.js';

/**
 * The versions of the loaded packages that the check supports: the major
 * versions of the peer dependency on `typescript` and of the dependencies on
 * the data packages, whose formats change only with a major version.
 */
export const SUPPORTED_RANGES: Readonly<Record<string, string>> = {
  typescript: '^6',
  'web-features': '^3',
  '@mdn/browser-compat-data': '^8',
};

/**
 * What the check needs the data packages for, named when they are missing.
 */
const PURPOSES: Readonly<Record<string, string>> = {
  'web-features': 'browser targets',
  '@mdn/browser-compat-data': 'TypeScript targets',
};

/**
 * Loads the packages of this library.
 */
export const OWN_DEPENDENCIES: DependencyContext = { source: 'own' };

/**
 * Finds a package that a directory resolves through its own `node_modules`
 * folders and those of its parents. Unlike `require.resolve`, this ignores
 * `NODE_PATH`, which package managers such as pnpm set for scripts to a
 * folder with all hoisted packages.
 *
 * @param name - The package name.
 * @param directory - An absolute directory.
 * @returns The real path of the package, or `undefined`.
 */
export async function findPackageDirectory(name: string, directory: string): Promise<string | undefined> {
  let current: string;
  try {
    current = await realpath(directory);
  } catch {
    return undefined;
  }
  for (;;) {
    const candidate = join(current, 'node_modules', name);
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
 * Resolves a package that the check loads, from this library or from the
 * repository root. Packages of the repository must be in a supported version.
 *
 * @param name - The package name, a key of {@link SUPPORTED_RANGES}.
 * @param context - Where to resolve the package from.
 * @returns The resolved package.
 * @throws {MissingDependencyError} If the package cannot be found.
 * @throws {UnsupportedDependencyError} If the repository provides an unsupported version.
 */
export async function resolveDependency(name: string, context: DependencyContext): Promise<ResolvedDependency> {
  const range = SUPPORTED_RANGES[name] ?? '*';
  const repository = context.source === 'repository';
  // Only the own packages need the location of this library, which a bundle does not have.
  const base = repository ? context.root : dirname(fileURLToPath(import.meta.url));
  const missing = new MissingDependencyError(
    { packageName: name, range, directory: base, purpose: PURPOSES[name] },
    repository,
  );
  const directory = await findPackageDirectory(name, base);
  if (directory === undefined) throw missing;
  let entry: string;
  try {
    // A path resolves the `main` of exactly the package found, without `NODE_PATH` or export conditions.
    entry = createRequire(join(directory, 'package.json')).resolve(directory);
  } catch {
    throw missing;
  }
  const version = (await findUpPackage({ workingDir: directory }))?.packageJson.version;
  if (typeof version !== 'string') throw missing;
  if (repository && !semver.satisfies(version, range)) {
    throw new UnsupportedDependencyError({ packageName: name, range, directory, version });
  }
  return { name, version, entry, directory };
}

/**
 * Resolves the data packages that the check loads, `@mdn/browser-compat-data`
 * and, for browser environments, `web-features`, from this library or from the
 * repository root.
 *
 * @param context - Where to resolve the packages from.
 * @param browser - Whether a browser environment is checked, which needs `web-features`.
 * @returns The resolved packages.
 * @throws {MissingDependencyError} If a package cannot be found.
 * @throws {UnsupportedDependencyError} If the repository provides an unsupported version.
 */
export async function resolveDataDependencies(
  context: DependencyContext = OWN_DEPENDENCIES,
  browser = true,
): Promise<DataDependencies> {
  const [webFeatures, browserCompatData] = await Promise.all([
    browser ? resolveDependency('web-features', context) : undefined,
    resolveDependency('@mdn/browser-compat-data', context),
  ]);
  return webFeatures === undefined ? { browserCompatData } : { webFeatures, browserCompatData };
}

/**
 * Imports the entry point of a resolved package.
 *
 * @param dependency - The resolved package.
 * @param json - Whether the entry point is a JSON file.
 * @returns The module namespace.
 */
export async function importDependency<T>(dependency: ResolvedDependency, json = false): Promise<T> {
  const url = pathToFileURL(dependency.entry).href;
  return (await (json ? import(url, { with: { type: 'json' } }) : import(url))) as T;
}
