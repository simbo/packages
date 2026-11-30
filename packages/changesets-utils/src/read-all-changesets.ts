import { copyFile, mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readChangesets } from '@changesets/read';
import type { NewChangeset } from '@changesets/types';
import { stringifyError } from '@simbo/stringify-error';

import type { ChangesetProblem } from './changesets-utils.types.js';
import { compareStrings } from './paths.js';

/**
 * The changesets of a repository, with the problems of invalid ones.
 */
export interface AllChangesets {
  /**
   * The valid changesets.
   */
  changesets: NewChangeset[];

  /**
   * The problems of invalid changesets.
   */
  problems: ChangesetProblem[];
}

/**
 * Reads all changesets and collects a problem for every invalid one.
 *
 * `readChangesets()` stops at the first invalid file and does not name it.
 * Only then each file of `.changeset/` and `.changeset/pre/` is read on its
 * own from a temporary copy, so that the rules of `@changesets/read` decide
 * which files are changesets and which of them are invalid.
 *
 * @param rootDir - The root directory with `.changeset/`.
 * @returns The valid changesets and the problems.
 * @throws {Error} if `.changeset/` is missing or cannot be read.
 */
export async function readAllChangesets(rootDir: string): Promise<AllChangesets> {
  let firstError: unknown;
  try {
    return { changesets: await readChangesets(rootDir), problems: [] };
  } catch (error) {
    firstError = error;
  }

  const entries = await listEntries(rootDir, firstError);
  const tempDir = await mkdtemp(join(tmpdir(), 'changesets-utils-'));
  const changesets: NewChangeset[] = [];
  const problems: ChangesetProblem[] = [];
  try {
    for (const [index, entry] of entries.entries()) {
      const isolatedRoot = join(tempDir, String(index));
      const target = join(isolatedRoot, '.changeset', entry);
      await mkdir(join(target, '..'), { recursive: true });
      await copyFile(join(rootDir, '.changeset', entry), target);
      try {
        changesets.push(...(await readChangesets(isolatedRoot)));
      } catch (error) {
        problems.push({ file: `.changeset/${entry}`, message: stringifyError(error) });
      }
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  // An error that no single file reproduces still keeps Changesets from reading.
  if (problems.length === 0) problems.push({ message: stringifyError(firstError) });
  changesets.sort((a, b) => compareStrings(a.id, b.id));
  return { changesets, problems };
}

/**
 * Lists the files of `.changeset/` and `.changeset/pre/`, as `@changesets/read` does.
 *
 * @param rootDir - The root directory.
 * @param readError - The error of `readChangesets()`, thrown if `.changeset/` cannot be read.
 * @returns The file paths relative to `.changeset/`.
 */
async function listEntries(rootDir: string, readError: unknown): Promise<string[]> {
  const base = join(rootDir, '.changeset');
  let entries: string[];
  try {
    entries = (await readdir(base, { withFileTypes: true })).filter(e => e.isFile()).map(e => e.name);
  } catch {
    throw readError;
  }
  try {
    const pre = await readdir(join(base, 'pre'), { withFileTypes: true });
    entries.push(...pre.filter(e => e.isFile()).map(e => `pre/${e.name}`));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  return entries;
}
