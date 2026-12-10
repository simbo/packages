import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { findPackagePaths } from './find-package-paths.js';

describe('findPackagePaths()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds the workspaces of a monorepo, sorted by path', async () => {
    await fixture.pnpmMonorepo();

    await expect(findPackagePaths({ workingDir: fixture.root })).resolves.toEqual({
      path: fixture.root,
      monorepo: true,
      packages: [
        { relativePath: 'packages/a', absolutePath: join(fixture.root, 'packages/a'), isRoot: false },
        { relativePath: 'packages/b', absolutePath: join(fixture.root, 'packages/b'), isRoot: false },
      ],
    });
  });

  it('puts the root of a monorepo in front with includeRoot', async () => {
    await fixture.pnpmMonorepo();

    const result = await findPackagePaths({ workingDir: fixture.root, includeRoot: true });

    expect(result?.packages).toEqual([
      { relativePath: '', absolutePath: fixture.root, isRoot: true },
      { relativePath: 'packages/a', absolutePath: join(fixture.root, 'packages/a'), isRoot: false },
      { relativePath: 'packages/b', absolutePath: join(fixture.root, 'packages/b'), isRoot: false },
    ]);
  });

  it('finds the packages of a monorepo from a folder inside a workspace', async () => {
    await fixture.pnpmMonorepo();
    await fixture.write('packages/b/src/index.ts', '');

    const result = await findPackagePaths({ workingDir: join(fixture.root, 'packages/b/src'), includeRoot: true });

    expect(result?.path).toBe(fixture.root);
    expect(result?.packages.map(({ relativePath }) => relativePath)).toEqual(['', 'packages/a', 'packages/b']);
  });

  it('lists a root that is also a workspace once', async () => {
    await fixture.write('package.json', { name: 'root', private: true });
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - .\n  - packages/*\n');
    await fixture.workspace('packages/a', '@scope/a');

    const withoutRoot = await findPackagePaths({ workingDir: fixture.root });
    const withRoot = await findPackagePaths({ workingDir: fixture.root, includeRoot: true });

    const expected = [
      { relativePath: '', absolutePath: fixture.root, isRoot: true },
      { relativePath: 'packages/a', absolutePath: join(fixture.root, 'packages/a'), isRoot: false },
    ];
    expect(withoutRoot?.packages).toEqual(expected);
    expect(withRoot?.packages).toEqual(expected);
  });

  it('finds only the nearest package outside a monorepo, with or without includeRoot', async () => {
    await fixture.workspace('single', 'single');
    await fixture.write('single/src/index.ts', '');
    const workingDir = join(fixture.root, 'single/src');
    const expected = {
      path: join(fixture.root, 'single'),
      monorepo: false,
      packages: [{ relativePath: '', absolutePath: join(fixture.root, 'single'), isRoot: true }],
    };

    await expect(findPackagePaths({ workingDir })).resolves.toEqual(expected);
    await expect(findPackagePaths({ workingDir, includeRoot: true })).resolves.toEqual(expected);
  });

  it('does not read the manifests of the packages', async () => {
    await fixture.write('package.json', { name: 'root', private: true });
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
    await fixture.write('packages/a/package.json', { name: '@scope/a' });

    const result = await findPackagePaths({ workingDir: fixture.root, includeRoot: true });

    expect(result?.packages.map(({ relativePath }) => relativePath)).toEqual(['', 'packages/a']);
  });

  it('rejects a monorepo without workspaces', async () => {
    await fixture.write('package.json', { name: 'root', private: true });
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');

    await expect(findPackagePaths({ workingDir: fixture.root })).rejects.toThrow(
      `No workspaces found in ${fixture.root}.`,
    );
  });

  it('searches from the current working directory by default', async () => {
    const result = await findPackagePaths();

    expect(result?.path).toBe(resolve(import.meta.dirname, '../../..'));
    expect(result?.monorepo).toBe(true);
    expect(result?.packages).toContainEqual({
      relativePath: 'packages/monorepo-utils',
      absolutePath: resolve(import.meta.dirname, '..'),
      isRoot: false,
    });
  });

  it('rejects outside of a monorepo with requireMonorepo', async () => {
    await fixture.workspace('single', 'single');
    const workingDir = join(fixture.root, 'single');

    await expect(findPackagePaths({ workingDir, requireMonorepo: true })).rejects.toThrow(
      `No monorepo found from ${workingDir}.`,
    );
    await expect(findPackagePaths({ workingDir: fixture.root, requireMonorepo: true })).rejects.toThrow(
      `No monorepo found from ${fixture.root}.`,
    );
  });

  it('finds the workspaces of a monorepo with requireMonorepo', async () => {
    await fixture.pnpmMonorepo();

    const result = await findPackagePaths({ workingDir: fixture.root, requireMonorepo: true });

    expect(result.monorepo).toBe(true);
    expect(result.packages.map(({ relativePath }) => relativePath)).toEqual(['packages/a', 'packages/b']);
  });

  it('returns undefined if no package contains the directory', async () => {
    await expect(findPackagePaths({ workingDir: fixture.root })).resolves.toBeUndefined();
  });
});
