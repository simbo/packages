import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cwd } from 'node:process';

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { assertInRunnerDirectory, findRunnerDirectories, isInRunnerDirectory } from './runner-directories.js';

let root: string;
let workspace: string;
let temp: string;
let outside: string;

beforeAll(async () => {
  // The temporary directory of the system may be a link itself, as on macOS.
  const created = await mkdtemp(join(tmpdir(), 'github-actions-utils-'));
  root = await realpath(created);
  workspace = join(root, 'workspace');
  temp = join(root, 'temp');
  outside = join(root, 'outside');
  for (const directory of [workspace, temp, outside, join(workspace, 'dist')]) {
    await mkdir(directory);
  }
  await writeFile(join(workspace, 'dist', 'a.tgz'), 'a');
  await writeFile(join(temp, 'notes.md'), 'notes');
  await writeFile(join(outside, 'secret.txt'), 'secret');
  await symlink(join(outside, 'secret.txt'), join(workspace, 'file-link'));
  await symlink(outside, join(workspace, 'directory-link'));
  await symlink(join(temp, 'notes.md'), join(workspace, 'notes-link'));
  await symlink(workspace, join(root, 'workspace-link'));
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

/**
 * Sets the directories of the runner.
 *
 * @param workspaceDirectory - The value of `GITHUB_WORKSPACE`.
 * @param tempDirectory - The value of `RUNNER_TEMP`.
 */
function stubRunner(workspaceDirectory: string | undefined, tempDirectory: string | undefined): void {
  vi.stubEnv('GITHUB_WORKSPACE', workspaceDirectory);
  vi.stubEnv('RUNNER_TEMP', tempDirectory);
}

describe('findRunnerDirectories', () => {
  it('returns the workspace and the temporary directory', async () => {
    stubRunner(workspace, temp);
    expect(await findRunnerDirectories()).toEqual([workspace, temp]);
  });

  it('resolves symbolic links', async () => {
    stubRunner(join(root, 'workspace-link'), temp);
    expect(await findRunnerDirectories()).toEqual([workspace, temp]);
  });

  it('falls back to the current working directory without GITHUB_WORKSPACE', async () => {
    stubRunner(undefined, temp);
    expect(await findRunnerDirectories()).toEqual([await realpath(cwd()), temp]);
  });

  it('leaves out the temporary directory without RUNNER_TEMP', async () => {
    stubRunner(workspace, undefined);
    expect(await findRunnerDirectories()).toEqual([workspace]);
    stubRunner(workspace, '');
    expect(await findRunnerDirectories()).toEqual([workspace]);
  });

  it('leaves out a directory that does not exist', async () => {
    stubRunner(join(root, 'missing'), temp);
    expect(await findRunnerDirectories()).toEqual([temp]);
  });
});

describe('isInRunnerDirectory', () => {
  it.each([
    ['a file in the workspace', ['workspace', 'dist', 'a.tgz']],
    ['a directory in the workspace', ['workspace', 'dist']],
    ['a file in the temporary directory', ['temp', 'notes.md']],
    ['a link to a file in the temporary directory', ['workspace', 'notes-link']],
    ['a file through a link to the workspace', ['workspace-link', 'dist', 'a.tgz']],
  ])('returns true for %s', async (_, segments) => {
    stubRunner(workspace, temp);
    expect(await isInRunnerDirectory(join(root, ...segments))).toBe(true);
  });

  it.each([
    ['a file outside', ['outside', 'secret.txt']],
    ['a link to a file outside', ['workspace', 'file-link']],
    ['a file through a link to a directory outside', ['workspace', 'directory-link', 'secret.txt']],
    ['the workspace itself', ['workspace']],
    ['the temporary directory itself', ['temp']],
    ['the parent of the workspace', []],
  ])('returns false for %s', async (_, segments) => {
    stubRunner(workspace, temp);
    expect(await isInRunnerDirectory(join(root, ...segments))).toBe(false);
  });

  it('returns false for a file in the temporary directory without RUNNER_TEMP', async () => {
    stubRunner(workspace, undefined);
    expect(await isInRunnerDirectory(join(temp, 'notes.md'))).toBe(false);
  });

  it('uses the given directories', async () => {
    stubRunner(outside, undefined);
    const directories = [workspace];
    expect(await isInRunnerDirectory(join(workspace, 'dist', 'a.tgz'), directories)).toBe(true);
    expect(await isInRunnerDirectory(join(outside, 'secret.txt'), directories)).toBe(false);
  });

  it('rejects a path that does not exist', async () => {
    stubRunner(workspace, temp);
    await expect(isInRunnerDirectory(join(workspace, 'missing.tgz'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

describe('assertInRunnerDirectory', () => {
  it('resolves for a path inside', async () => {
    stubRunner(workspace, temp);
    await expect(assertInRunnerDirectory(join(workspace, 'dist', 'a.tgz'))).resolves.toBeUndefined();
  });

  it('rejects a path outside and names it', async () => {
    stubRunner(workspace, temp);
    const path = join(workspace, 'file-link');
    await expect(assertInRunnerDirectory(path, [workspace, temp])).rejects.toThrow(
      `Path is outside of the workspace and the temporary directory of the runner: ${path}`,
    );
  });

  it('rejects a path that does not exist', async () => {
    stubRunner(workspace, temp);
    await expect(assertInRunnerDirectory(join(workspace, 'missing.tgz'))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
