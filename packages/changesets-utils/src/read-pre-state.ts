import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { PreState } from '@changesets/types';

import type { PreModeState } from './internal.types.js';

/**
 * Reads `.changeset/pre.json` as `readPreState()` of `@changesets/pre` does,
 * but without changing any file.
 *
 * `readPreState()` migrates a pre mode state of Changesets 2 on every read: it
 * moves the changesets that `changesets` lists to `.changeset/pre/` and drops
 * `changesets` and `initialVersions` from `pre.json`. Here, the state is
 * migrated in memory and the listed IDs are returned, so that they can be
 * treated as changesets of earlier pre releases.
 *
 * @param rootDir - The root directory with `.changeset/`.
 * @returns The pre mode state, or `undefined` outside pre mode.
 * @throws {Error} if `pre.json` cannot be read or parsed, or its `changesets` are not a list of IDs.
 */
export async function readPreState(rootDir: string): Promise<PreModeState | undefined> {
  let contents: string;
  try {
    contents = await readFile(join(rootDir, '.changeset', 'pre.json'), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }

  // Changesets treats a falsy state as no pre mode and `changesets: null` as missing.
  const parsed = JSON.parse(contents) as (PreState & { changesets?: unknown; initialVersions?: unknown }) | null;
  if (!parsed) return undefined;
  const { changesets, initialVersions, ...state } = parsed;
  const earlierIds = changesets ?? [];
  if (!Array.isArray(earlierIds) || earlierIds.some(id => typeof id !== 'string')) {
    throw new Error('The "changesets" of .changeset/pre.json are not a list of IDs.');
  }
  return { state, earlierIds: earlierIds as string[] };
}
