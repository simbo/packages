import { join } from 'node:path';
import { chdir, cwd } from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { readPackageManifests } from './read-package-manifests.js';

describe('readPackageManifests()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fixture.cleanup();
  });

  it('reads the manifests of the workspaces of a monorepo, sorted by path', async () => {
    await fixture.pnpmMonorepo();

    const result = await readPackageManifests({ workingDir: fixture.root, concurrency: 1 });

    expect(result).toEqual({
      path: fixture.root,
      monorepo: true,
      packages: [
        {
          name: '@scope/a',
          version: '1.0.0',
          private: false,
          relativePath: 'packages/a',
          absolutePath: join(fixture.root, 'packages/a'),
          folderName: 'a',
          isRoot: false,
          packageJson: { name: '@scope/a', version: '1.0.0', description: 'The @scope/a package.' },
        },
        {
          name: '@scope/b',
          version: '1.0.0',
          private: false,
          relativePath: 'packages/b',
          absolutePath: join(fixture.root, 'packages/b'),
          folderName: 'b',
          isRoot: false,
          packageJson: { name: '@scope/b', version: '1.0.0', description: 'The @scope/b package.' },
        },
      ],
    });
  });

  it('reads packages without version, description, and README', async () => {
    await fixture.write('package.json', { name: 'root', private: true });
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
    await fixture.write('packages/tool/package.json', { name: 'tool', private: true, scripts: { build: 'tsc' } });

    const result = await readPackageManifests({ workingDir: fixture.root });

    expect(result?.packages).toEqual([
      {
        name: 'tool',
        version: undefined,
        private: true,
        relativePath: 'packages/tool',
        absolutePath: join(fixture.root, 'packages/tool'),
        folderName: 'tool',
        isRoot: false,
        packageJson: { name: 'tool', private: true, scripts: { build: 'tsc' } },
      },
    ]);
  });

  it('reads the root of a monorepo in front with includeRoot', async () => {
    await fixture.pnpmMonorepo();

    const result = await readPackageManifests({ workingDir: fixture.root, includeRoot: true });

    expect(
      result?.packages.map(({ name, relativePath, isRoot, private: isPrivate }) => [
        name,
        relativePath,
        isRoot,
        isPrivate,
      ]),
    ).toEqual([
      ['root', '', true, true],
      ['@scope/a', 'packages/a', false, false],
      ['@scope/b', 'packages/b', false, false],
    ]);
  });

  it('reads only the package outside a monorepo', async () => {
    await fixture.write('single/package.json', { name: 'single', version: '2.0.0' });

    const result = await readPackageManifests({ workingDir: join(fixture.root, 'single') });

    expect(result?.path).toBe(join(fixture.root, 'single'));
    expect(result?.monorepo).toBe(false);
    expect(
      result?.packages.map(({ name, version, relativePath, isRoot }) => ({ name, version, relativePath, isRoot })),
    ).toEqual([{ name: 'single', version: '2.0.0', relativePath: '', isRoot: true }]);
  });

  it('returns undefined if no package contains the directory', async () => {
    await expect(readPackageManifests({ workingDir: fixture.root })).resolves.toBeUndefined();
  });

  it('rejects a package without name while finding the packages', async () => {
    await fixture.write('single/package.json', { version: '1.0.0' });

    await expect(readPackageManifests({ workingDir: join(fixture.root, 'single') })).rejects.toThrow(
      /^Failed to read the monorepo at .+: The following package\.jsons are missing the "name" field:/,
    );
  });

  it('reports a blank name', async () => {
    await fixture.write('single/package.json', { name: ' ' });

    await expect(readPackageManifests({ workingDir: join(fixture.root, 'single') })).rejects.toThrow(
      'Invalid package.json at .: name is required',
    );
  });

  it('reports a version that is not a string', async () => {
    await fixture.write('single/package.json', { name: 'single', version: 1 });

    await expect(readPackageManifests({ workingDir: join(fixture.root, 'single') })).rejects.toThrow(
      'Invalid package.json at .: version must be a string',
    );
  });

  it('reports the root and every workspace that cannot be read, in the order of the packages', async () => {
    await fixture.pnpmMonorepo();
    await fixture.write('package.json', { name: 'root', version: false });
    await fixture.write('packages/b/package.json', { name: '@scope/b', version: 2 });

    await expect(readPackageManifests({ workingDir: fixture.root, includeRoot: true })).rejects.toThrow(
      'Failed to read packages: . (Invalid package.json at .: version must be a string), packages/b (Invalid package.json at packages/b: version must be a string)',
    );
  });

  it('reads from the current working directory by default', async () => {
    await fixture.pnpmMonorepo();
    const previous = cwd();
    chdir(join(fixture.root, 'packages/b'));
    try {
      const result = await readPackageManifests();

      expect(result?.path).toBe(fixture.root);
      expect(result?.packages.map(({ name }) => name)).toEqual(['@scope/a', '@scope/b']);
    } finally {
      chdir(previous);
    }
  });

  it('reads all packages in CI', async () => {
    vi.stubEnv('CI', 'true');
    await fixture.pnpmMonorepo();

    const result = await readPackageManifests({ workingDir: fixture.root });

    expect(result?.packages).toHaveLength(2);
  });

  it('rejects outside of a monorepo with requireMonorepo before reading the package', async () => {
    await fixture.write('single/package.json', { name: 'single', version: 1 });

    await expect(
      readPackageManifests({ workingDir: join(fixture.root, 'single'), requireMonorepo: true }),
    ).rejects.toThrow(`No monorepo found from ${join(fixture.root, 'single')}.`);
  });

  it('rejects an invalid concurrency', async () => {
    await fixture.pnpmMonorepo();

    await expect(readPackageManifests({ workingDir: fixture.root, concurrency: 0 })).rejects.toThrow(TypeError);
  });
});
