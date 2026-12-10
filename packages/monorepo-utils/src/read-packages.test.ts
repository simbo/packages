import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { readPackages } from './read-packages.js';

describe('readPackages()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture.cleanup();
  });

  it('reads the workspaces of a monorepo, sorted by path', async () => {
    await fixture.pnpmMonorepo();

    const result = await readPackages({ workingDir: fixture.root, concurrency: 1 });

    expect(result?.path).toBe(fixture.root);
    expect(result?.monorepo).toBe(true);
    expect(
      result?.packages.map(({ name, relativePath, title, isRoot }) => ({ name, relativePath, title, isRoot })),
    ).toEqual([
      { name: '@scope/a', relativePath: 'packages/a', title: '@scope/a', isRoot: false },
      { name: '@scope/b', relativePath: 'packages/b', title: '@scope/b', isRoot: false },
    ]);
  });

  it('reads the root of a monorepo in front with includeRoot', async () => {
    await fixture.pnpmMonorepo();
    await fixture.workspace('.', 'root');

    const result = await readPackages({ workingDir: fixture.root, includeRoot: true });

    expect(
      result?.packages.map(({ name, relativePath, absolutePath, isRoot }) => ({
        name,
        relativePath,
        absolutePath,
        isRoot,
      })),
    ).toEqual([
      { name: 'root', relativePath: '', absolutePath: fixture.root, isRoot: true },
      { name: '@scope/a', relativePath: 'packages/a', absolutePath: join(fixture.root, 'packages/a'), isRoot: false },
      { name: '@scope/b', relativePath: 'packages/b', absolutePath: join(fixture.root, 'packages/b'), isRoot: false },
    ]);
  });

  it('reads the packages of a monorepo from a folder inside a workspace, relative to the root', async () => {
    await fixture.pnpmMonorepo();
    await fixture.write('packages/b/src/index.ts', '');

    const result = await readPackages({ workingDir: join(fixture.root, 'packages/b/src') });

    expect(result?.path).toBe(fixture.root);
    expect(result?.packages.map(({ relativePath }) => relativePath)).toEqual(['packages/a', 'packages/b']);
  });

  it('reads only the package outside a monorepo', async () => {
    await fixture.workspace('single', 'single');

    const result = await readPackages({ workingDir: join(fixture.root, 'single') });

    expect(result?.path).toBe(join(fixture.root, 'single'));
    expect(result?.monorepo).toBe(false);
    expect(result?.packages.map(({ name, relativePath, isRoot }) => ({ name, relativePath, isRoot }))).toEqual([
      { name: 'single', relativePath: '', isRoot: true },
    ]);
  });

  it('returns undefined if no package contains the directory', async () => {
    await expect(readPackages({ workingDir: fixture.root })).resolves.toBeUndefined();
  });

  it('reports a workspace that cannot be read', async () => {
    await fixture.pnpmMonorepo();
    await rm(join(fixture.root, 'packages/b/README.md'));

    await expect(readPackages({ workingDir: fixture.root })).rejects.toThrow(
      /^Failed to read package: packages\/b \(Failed to read README\.md at packages\/b: .+\)$/,
    );
  });

  it('reports the root and every workspace that cannot be read, in the order of the packages', async () => {
    await fixture.pnpmMonorepo();
    await rm(join(fixture.root, 'packages/a/README.md'));

    await expect(readPackages({ workingDir: fixture.root, includeRoot: true })).rejects.toThrow(
      /^Failed to read packages: \. \(Invalid package\.json at \.: version is required\), packages\/a \(.+\)$/,
    );
  });

  it('reads from the current working directory by default', async () => {
    await fixture.pnpmMonorepo();
    const previous = cwd();
    chdir(join(fixture.root, 'packages/b'));
    try {
      const result = await readPackages();

      expect(result?.path).toBe(fixture.root);
      expect(result?.packages.map(({ name }) => name)).toEqual(['@scope/a', '@scope/b']);
    } finally {
      chdir(previous);
    }
  });

  it('reads all packages in CI', async () => {
    vi.stubEnv('CI', 'true');
    await fixture.pnpmMonorepo();

    const result = await readPackages({ workingDir: fixture.root });

    expect(result?.packages).toHaveLength(2);
  });

  it('rejects outside of a monorepo with requireMonorepo before reading the package', async () => {
    await fixture.write('single/package.json', { name: 'single' });

    await expect(readPackages({ workingDir: join(fixture.root, 'single'), requireMonorepo: true })).rejects.toThrow(
      `No monorepo found from ${join(fixture.root, 'single')}.`,
    );
  });

  it('rejects an invalid concurrency', async () => {
    await fixture.pnpmMonorepo();

    await expect(readPackages({ workingDir: fixture.root, concurrency: 0 })).rejects.toThrow(TypeError);
  });
});
