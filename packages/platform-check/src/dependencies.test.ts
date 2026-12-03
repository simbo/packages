import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import semver from 'semver';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, linkPackages, LOADED_PACKAGES, type Fixture } from '../tests/fixture.js';

import { findPackageDirectory, OWN_DEPENDENCIES, resolveDependency, SUPPORTED_RANGES } from './dependencies.js';
import { MissingDependencyError, UnsupportedDependencyError } from './dependency-errors.js';

const PACKAGE_DIRECTORY = join(import.meta.dirname, '..');

describe('SUPPORTED_RANGES', () => {
  it('follows the major versions that the library depends on', async () => {
    const manifest = JSON.parse(await readFile(join(PACKAGE_DIRECTORY, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
      peerDependencies: Record<string, string>;
    };
    const ranges = { ...manifest.dependencies, ...manifest.peerDependencies };

    const compare = (a: string, b: string): number => a.localeCompare(b);

    expect(Object.keys(SUPPORTED_RANGES).toSorted(compare)).toEqual(LOADED_PACKAGES.toSorted(compare));
    for (const name of LOADED_PACKAGES) {
      expect(SUPPORTED_RANGES[name]).toBe(`^${String(semver.minVersion(ranges[name] ?? '')?.major)}`);
    }
  });
});

describe('resolveDependency()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
    await fixture.write('package.json', { name: 'repository', version: '0.0.0' });
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('resolves the packages of this library', async () => {
    const dependency = await resolveDependency('typescript', OWN_DEPENDENCIES);

    expect(dependency.directory).toBe(await findPackageDirectory('typescript', PACKAGE_DIRECTORY));
    expect(dependency.entry.startsWith(dependency.directory)).toBe(true);
    expect(semver.satisfies(dependency.version, '^6')).toBe(true);
  });

  it('resolves the packages of the repository root', async () => {
    await linkPackages(fixture);

    for (const name of LOADED_PACKAGES) {
      const dependency = await resolveDependency(name, { source: 'repository', root: fixture.root });

      expect(dependency.directory).toBe(await findPackageDirectory(name, fixture.root));
      expect(dependency.name).toBe(name);
    }
  });

  it('tells what to install if the repository root lacks a package', async () => {
    const resolving = resolveDependency('web-features', { source: 'repository', root: fixture.root });

    await expect(resolving).rejects.toThrow(MissingDependencyError);
    await expect(resolving).rejects.toMatchObject({
      packageName: 'web-features',
      range: '^3',
      directory: fixture.root,
      purpose: 'browser targets',
      message: `Cannot find web-features from ${fixture.root}, which the check needs for browser targets. Add web-features@^3 as a devDependency of the repository root.`,
    });
  });

  it('rejects a version of the repository outside the supported range', async () => {
    await fixture.write('node_modules/typescript/package.json', {
      name: 'typescript',
      version: '5.9.3',
      main: 'index.js',
    });
    await fixture.write('node_modules/typescript/index.js', 'module.exports = {};\n');

    const resolving = resolveDependency('typescript', { source: 'repository', root: fixture.root });

    await expect(resolving).rejects.toThrow(UnsupportedDependencyError);
    await expect(resolving).rejects.toThrow('typescript 5.9.3');
    await expect(resolving).rejects.toMatchObject({ packageName: 'typescript', range: '^6', version: '5.9.3' });
  });
});

describe('findPackageDirectory()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds a package in the node_modules folders of a directory and its parents', async () => {
    await fixture.write('node_modules/example/package.json', { name: 'example', version: '1.0.0' });
    await fixture.write('packages/lib/package.json', { name: 'lib', version: '1.0.0' });

    await expect(findPackageDirectory('example', join(fixture.root, 'packages/lib'))).resolves.toBe(
      join(fixture.root, 'node_modules/example'),
    );
  });

  it('returns undefined for a missing package or directory', async () => {
    await expect(findPackageDirectory('example', fixture.root)).resolves.toBeUndefined();
    await expect(findPackageDirectory('example', join(fixture.root, 'missing'))).resolves.toBeUndefined();
  });
});
