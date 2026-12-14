import { assembleReleasePlan } from '@changesets/assemble-release-plan';
import { shouldSkipPackage } from '@changesets/should-skip-package';
import type { ReleasePlan as ChangesetsReleasePlan, Config, NewChangeset, Packages, PreState } from '@changesets/types';
import { stringifyError } from '@simbo/stringify-error';

import type { ChangesetProblem, PackageRelease, ReleasePlan } from './changesets-utils.types.js';
import type { BuiltReleasePlan } from './internal.types.js';
import { changesetFile, compareStrings, packageDir } from './paths.js';

/**
 * Assembles the release plan as `changeset status` does and collects a
 * problem for every changeset that `assembleReleasePlan()` rejects, such as a
 * changeset for an unknown package or a mixed changeset.
 *
 * If the changesets that Changesets accepts one by one still fail together,
 * nothing is planned and none of them is plannable.
 *
 * @param changesets - The valid changesets.
 * @param packages - The packages.
 * @param config - The configuration.
 * @param preState - The pre mode state.
 * @returns The release plan, the plannable changesets, and the problems.
 */
export function buildReleasePlan(
  changesets: readonly NewChangeset[],
  packages: Packages,
  config: Config,
  preState: PreState | undefined,
): BuiltReleasePlan {
  const problems: ChangesetProblem[] = [];
  let plannable = [...changesets];
  let plan = tryAssemble(plannable, packages, config, preState);

  if (plan instanceof Error) {
    // The first error stops Changesets; planning each changeset alone names every invalid one.
    plannable = changesets.filter(changeset => {
      const result = tryAssemble([changeset], packages, config, preState);
      if (result instanceof Error) problems.push({ file: changesetFile(changeset.id), message: result.message });
      return !(result instanceof Error);
    });
    plan = tryAssemble(plannable, packages, config, preState);
    if (plan instanceof Error) {
      return { releases: [], pending: [], plannable: [], problems: [...problems, { message: plan.message }] };
    }
  }

  return { ...toReleasePlan(plan, packages, config), plannable, problems };
}

/**
 * Runs `assembleReleasePlan()` and returns its error instead of throwing it.
 *
 * @param changesets - The changesets.
 * @param packages - The packages.
 * @param config - The configuration.
 * @param preState - The pre mode state.
 * @returns The release plan of Changesets, or the error.
 */
function tryAssemble(
  changesets: NewChangeset[],
  packages: Packages,
  config: Config,
  preState: PreState | undefined,
): ChangesetsReleasePlan | Error {
  try {
    return assembleReleasePlan(changesets, packages, config, preState);
  } catch (error) {
    return error instanceof Error ? error : new Error(stringifyError(error));
  }
}

/**
 * Converts the release plan of Changesets.
 *
 * `pending` follows `@changesets/apply-release-plan`: `changeset version`
 * consumes the changesets of the plan, except those that name an ignored or a
 * skipped private package.
 *
 * @param plan - The release plan of Changesets.
 * @param packages - The packages.
 * @param config - The configuration.
 * @returns The release plan.
 */
function toReleasePlan(plan: ChangesetsReleasePlan, packages: Packages, config: Config): Omit<ReleasePlan, 'rootDir'> {
  const packagesByName = new Map(packages.packages.map(pkg => [pkg.packageJson.name, pkg]));
  const skipOptions = { ignore: config.ignore, allowPrivatePackages: config.privatePackages.version };
  const isSkipped = (name: string): boolean => {
    const pkg = packagesByName.get(name);
    return pkg !== undefined && shouldSkipPackage(pkg, skipOptions);
  };

  const releases: PackageRelease[] = [];
  for (const release of plan.releases) {
    const pkg = packagesByName.get(release.name);
    if (!pkg || release.type === 'none') continue;
    releases.push({
      name: release.name,
      dir: packageDir(packages.rootDir, pkg),
      type: release.type,
      oldVersion: release.oldVersion,
      newVersion: release.newVersion,
      private: pkg.packageJson.private === true,
      changesets: release.changesets.map(id => changesetFile(id)).toSorted(compareStrings),
    });
  }
  releases.sort((a, b) => compareStrings(a.name, b.name));

  const pending = plan.changesets
    .filter(changeset => changeset.releases.every(release => !isSkipped(release.name)))
    .map(changeset => changesetFile(changeset.id))
    .toSorted(compareStrings);

  return { releases, pending };
}
