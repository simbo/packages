import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { readChangesets } from '@changesets/read';
import type { NewChangeset } from '@changesets/types';

import { changedChangesetIds } from './changed-changeset-ids.js';
import type { GitEnv } from './internal.types.js';
import { changesetFile } from './paths.js';

/**
 * Reads the changesets added or changed since a commit, as
 * `readChangesets(rootDir, since)` of `@changesets/read` does: only those
 * files are parsed, so that an invalid changeset that did not change does not
 * throw.
 *
 * The changed files are copied to a temporary root and read there, so that
 * the rules of `@changesets/read` decide which of them are changesets, while
 * the Git command takes an environment.
 *
 * @param rootDir - The root directory.
 * @param mergeBase - The commit to compare against.
 * @param env - The environment of the Git command, merged over `process.env`.
 * @returns The changesets.
 * @throws {Error} if a changed changeset is invalid.
 */
export async function readChangesetsSince(rootDir: string, mergeBase: string, env?: GitEnv): Promise<NewChangeset[]> {
  const ids = await changedChangesetIds(rootDir, mergeBase, env);
  const tempDir = await mkdtemp(join(tmpdir(), 'changesets-utils-'));
  try {
    await mkdir(join(tempDir, '.changeset'));
    for (const id of ids) {
      const target = join(tempDir, changesetFile(id));
      await mkdir(dirname(target), { recursive: true });
      await copyFile(join(rootDir, changesetFile(id)), target);
    }
    return await readChangesets(tempDir);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}
