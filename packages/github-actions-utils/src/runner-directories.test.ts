import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { assertInRunnerDirectory, findRunnerDirectories, resolveInRunnerDirectory } from './runner-directories.js';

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
  await symlink(temp, join(root, 'temp-link'));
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
    stubRunner(join(root, 'workspace-link'), join(root, 'temp-link'));
    expect(await findRunnerDirectories()).toEqual([workspace, temp]);
  });

  it('lists a directory that both variables lead to once', async () => {
    stubRunner(workspace, join(root, 'workspace-link'));
    expect(await findRunnerDirectories()).toEqual([workspace]);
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

  it.each([undefined, ''])('rejects GITHUB_WORKSPACE set to %j', async value => {
    stubRunner(value, temp);
    await expect(findRunnerDirectories()).rejects.toThrow('GITHUB_WORKSPACE is not set.');
  });
});

describe('resolveInRunnerDirectory', () => {
  it.each([
    ['a file in the workspace', ['workspace', 'dist', 'a.tgz'], ['workspace', 'dist', 'a.tgz']],
    ['a directory in the workspace', ['workspace', 'dist'], ['workspace', 'dist']],
    ['a file in the temporary directory', ['temp', 'notes.md'], ['temp', 'notes.md']],
    ['a link to a file in the temporary directory', ['workspace', 'notes-link'], ['temp', 'notes.md']],
    ['a file through a link to the workspace', ['workspace-link', 'dist', 'a.tgz'], ['workspace', 'dist', 'a.tgz']],
  ])('returns the resolved path for %s', async (_, segments, resolvedSegments) => {
    stubRunner(workspace, temp);
    expect(await resolveInRunnerDirectory(join(root, ...segments))).toBe(join(root, ...resolvedSegments));
  });

  it.each([
    ['a file outside', ['outside', 'secret.txt']],
    ['a link to a file outside', ['workspace', 'file-link']],
    ['a file through a link to a directory outside', ['workspace', 'directory-link', 'secret.txt']],
    ['the workspace itself', ['workspace']],
    ['the temporary directory itself', ['temp']],
    ['the parent of the workspace', []],
  ])('returns undefined for %s', async (_, segments) => {
    stubRunner(workspace, temp);
    expect(await resolveInRunnerDirectory(join(root, ...segments))).toBeUndefined();
  });

  it('returns undefined for a file in the temporary directory without RUNNER_TEMP', async () => {
    stubRunner(workspace, undefined);
    expect(await resolveInRunnerDirectory(join(temp, 'notes.md'))).toBeUndefined();
  });

  it('rejects a relative path', async () => {
    stubRunner(workspace, temp);
    await expect(resolveInRunnerDirectory('dist/a.tgz')).rejects.toThrow(
      'Cannot resolve the path "dist/a.tgz" (expected an absolute path).',
    );
  });

  it('rejects a path that does not exist and keeps the cause', async () => {
    stubRunner(workspace, temp);
    const path = join(workspace, 'missing.tgz');
    await expect(resolveInRunnerDirectory(path)).rejects.toThrow(`Cannot resolve the path "${path}".`);
    await expect(resolveInRunnerDirectory(path)).rejects.toHaveProperty('cause.code', 'ENOENT');
  });

  it('rejects without GITHUB_WORKSPACE', async () => {
    stubRunner(undefined, temp);
    await expect(resolveInRunnerDirectory(join(temp, 'notes.md'))).rejects.toThrow('GITHUB_WORKSPACE is not set.');
  });

  describe('with allowRoots', () => {
    it.each([
      ['the workspace itself', ['workspace'], ['workspace']],
      ['the temporary directory itself', ['temp'], ['temp']],
      ['a link to the workspace', ['workspace-link'], ['workspace']],
      ['a link to the temporary directory', ['temp-link'], ['temp']],
      ['a directory in the workspace', ['workspace', 'dist'], ['workspace', 'dist']],
      ['a file in the temporary directory', ['temp', 'notes.md'], ['temp', 'notes.md']],
    ])('returns the resolved path for %s', async (_, segments, resolvedSegments) => {
      stubRunner(workspace, temp);
      expect(await resolveInRunnerDirectory(join(root, ...segments), { allowRoots: true })).toBe(
        join(root, ...resolvedSegments),
      );
    });

    it.each([
      ['a directory outside', ['outside']],
      ['a link to a directory outside', ['workspace', 'directory-link']],
      ['a link to a file outside', ['workspace', 'file-link']],
      ['the parent of the workspace', []],
    ])('returns undefined for %s', async (_, segments) => {
      stubRunner(workspace, temp);
      expect(await resolveInRunnerDirectory(join(root, ...segments), { allowRoots: true })).toBeUndefined();
    });

    it('returns undefined for the temporary directory itself without RUNNER_TEMP', async () => {
      stubRunner(workspace, undefined);
      expect(await resolveInRunnerDirectory(temp, { allowRoots: true })).toBeUndefined();
    });

    it('returns undefined for the workspace itself with allowRoots set to false', async () => {
      stubRunner(workspace, temp);
      expect(await resolveInRunnerDirectory(workspace, { allowRoots: false })).toBeUndefined();
    });
  });
});

describe('assertInRunnerDirectory', () => {
  it('returns the resolved path for a path inside', async () => {
    stubRunner(workspace, temp);
    expect(await assertInRunnerDirectory(join(workspace, 'notes-link'))).toBe(join(temp, 'notes.md'));
  });

  it('rejects a path outside and names it', async () => {
    stubRunner(workspace, temp);
    const path = join(workspace, 'file-link');
    await expect(assertInRunnerDirectory(path)).rejects.toThrow(
      `Path is outside of the workspace and the temporary directory of the runner: ${path}`,
    );
  });

  it('rejects a path that does not exist', async () => {
    stubRunner(workspace, temp);
    const path = join(workspace, 'missing.tgz');
    await expect(assertInRunnerDirectory(path)).rejects.toThrow(`Cannot resolve the path "${path}".`);
  });

  it('rejects the workspace itself', async () => {
    stubRunner(workspace, temp);
    await expect(assertInRunnerDirectory(workspace)).rejects.toThrow(
      `Path is outside of the workspace and the temporary directory of the runner: ${workspace}`,
    );
  });

  it('returns the resolved path for a link to the workspace with allowRoots', async () => {
    stubRunner(workspace, temp);
    expect(await assertInRunnerDirectory(join(root, 'workspace-link'), { allowRoots: true })).toBe(workspace);
  });

  it('rejects a path outside with allowRoots', async () => {
    stubRunner(workspace, temp);
    const path = join(workspace, 'directory-link');
    await expect(assertInRunnerDirectory(path, { allowRoots: true })).rejects.toThrow(
      `Path is outside of the workspace and the temporary directory of the runner: ${path}`,
    );
  });
});
