import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { findPackageRoot } from './find-package-root.js';

describe('findPackageRoot()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds the root of a monorepo from its root', async () => {
    await fixture.pnpmMonorepo();

    await expect(findPackageRoot({ workingDir: fixture.root })).resolves.toEqual({
      path: fixture.root,
      monorepo: true,
    });
  });

  it('finds the root of a monorepo from a folder inside a workspace', async () => {
    await fixture.pnpmMonorepo();
    await fixture.write('packages/a/src/index.ts', '');

    await expect(findPackageRoot({ workingDir: join(fixture.root, 'packages/a/src') })).resolves.toEqual({
      path: fixture.root,
      monorepo: true,
    });
  });

  it('finds the nearest package outside a monorepo', async () => {
    await fixture.workspace('single', 'single');
    await fixture.write('single/src/index.ts', '');

    await expect(findPackageRoot({ workingDir: join(fixture.root, 'single/src') })).resolves.toEqual({
      path: join(fixture.root, 'single'),
      monorepo: false,
    });
  });

  it('finds the nearest workspace of npm workspaces without a lockfile', async () => {
    await fixture.npmMonorepo(false);

    await expect(findPackageRoot({ workingDir: join(fixture.root, 'packages/a') })).resolves.toEqual({
      path: join(fixture.root, 'packages/a'),
      monorepo: false,
    });
  });

  it('rejects if a package.json on the way up cannot be parsed', async () => {
    await fixture.workspace('single', 'single');
    await fixture.write('single/nested/package.json', '{ invalid');

    await expect(findPackageRoot({ workingDir: join(fixture.root, 'single/nested') })).rejects.toThrow(
      'Failed to read the monorepo',
    );
  });

  it('returns undefined if no package contains the directory', async () => {
    await expect(findPackageRoot({ workingDir: fixture.root })).resolves.toBeUndefined();
  });

  it('searches from the current working directory by default', async () => {
    await expect(findPackageRoot()).resolves.toEqual({
      path: resolve(import.meta.dirname, '../../..'),
      monorepo: true,
    });
  });
});
