import type { ChangesetsOptions, ReleasePlan } from './changesets-utils.types.js';
import { InvalidChangesetsError } from './errors.js';
import { getChangesetStatus } from './get-changeset-status.js';

/**
 * Returns what `changeset version` would do with all changesets: the packages
 * it would release and the changeset files it would consume. The changesets
 * are read from the working tree. All paths are relative to `rootDir`, the root
 * with `.changeset/` that the Changesets CLI uses.
 *
 * @param options - The options.
 * @returns The release plan.
 * @throws {InvalidChangesetsError} with all problems if a changeset, the configuration, or the pre mode state is invalid.
 * @throws {Error} if the packages or `.changeset/` cannot be read.
 */
export async function getReleasePlan(options: ChangesetsOptions = {}): Promise<ReleasePlan> {
  const { rootDir, problems, releases, pending } = await getChangesetStatus({ cwd: options.cwd });
  if (problems.length > 0) throw new InvalidChangesetsError(problems, rootDir);
  return { rootDir, releases, pending };
}
