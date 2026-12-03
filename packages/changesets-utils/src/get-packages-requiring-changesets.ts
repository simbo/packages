import { cwd as processCwd } from 'node:process';

import { getChangedPackagesSinceRef } from '@changesets/git';
import { shouldSkipPackage } from '@changesets/should-skip-package';

import { changedFilesByPackage } from './changed-files-by-package.js';
import type { ChangesetsBaseOptions, PackageRequiringChangesets } from './changesets-utils.types.js';
import { InvalidChangesetsError } from './errors.js';
import { loadWorkspace } from './load-workspace.js';
import { compareStrings, packageDir } from './paths.js';
import { resolveMergeBase } from './resolve-merge-base.js';

/**
 * Returns the changed packages that Changesets would version, with the files
 * that make them count as changed.
 *
 * The packages follow the rule of `changeset status`:
 * `getChangedPackagesSinceRef()` of `@changesets/git` with the
 * `changedFilePatterns` of the configuration, without the packages that
 * `ignore` or `privatePackages.version` skip. The working tree is compared
 * with the merge base of `HEAD` and `base`. Files outside of all packages, such
 * as root files of a monorepo, and paths that `changedFilePatterns` excludes
 * never count; dotfiles never match the default pattern `**`.
 *
 * Whether a package really requires a changeset is up to the caller.
 *
 * @param options - The options.
 * @returns The packages, sorted by name.
 * @throws {InvalidChangesetsError} if the configuration is invalid.
 * @throws {MissingHistoryError} if the merge base is missing from a shallow clone.
 * @throws {Error} if the packages cannot be read or `base` is unknown.
 */
export async function getPackagesRequiringChangesets(
  options: ChangesetsBaseOptions,
): Promise<PackageRequiringChangesets[]> {
  const { cwd = processCwd(), base } = options;
  const { packages, config, problems } = await loadWorkspace(cwd);
  const configProblems = problems.filter(problem => problem.file === '.changeset/config.json');
  if (!config || configProblems.length > 0) throw new InvalidChangesetsError(configProblems, packages.rootDir);

  const rootDir = packages.rootDir;
  const mergeBase = await resolveMergeBase(rootDir, base);
  const skipOptions = { ignore: config.ignore, allowPrivatePackages: config.privatePackages.version };
  const changed = await getChangedPackagesSinceRef({
    cwd: rootDir,
    ref: mergeBase,
    changedFilePatterns: config.changedFilePatterns,
  });

  const filesByDir = await changedFilesByPackage(rootDir, mergeBase, packages.packages, config.changedFilePatterns);
  return changed
    .filter(pkg => !shouldSkipPackage(pkg, skipOptions))
    .map(pkg => ({
      name: pkg.packageJson.name,
      dir: packageDir(rootDir, pkg),
      files: filesByDir.get(pkg.dir) ?? [],
    }))
    .toSorted((a, b) => compareStrings(a.name, b.name));
}
