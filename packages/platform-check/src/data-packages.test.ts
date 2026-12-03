import { symlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFetch, createFixture, linkPackages, type Fixture } from '../tests/fixture.js';

import {
  checkDataPackage,
  describeCheckDataPackages,
  describeDataPackage,
  fetchRegistryPackage,
  findBrowserslistDataPackages,
  readOwnManifest,
} from './data-packages.js';
import { resolveDataDependencies } from './dependencies.js';
import type { DataPackage } from './platform-check.types.js';

const DATE = new Date('2026-12-01');

const DATA: DataPackage = {
  name: 'web-features',
  dependent: '@simbo/platform-check',
  range: '^3.40.0',
  installed: '3.40.0',
  published: '2026-09-01T00:00:00Z',
  latestInRange: '3.48.0',
  latest: '3.48.0',
  latestPublished: '2026-11-26T00:00:00Z',
};

describe('checkDataPackage()', () => {
  it('reports an installed version older than the maximum age with a newer version in range', () => {
    expect(checkDataPackage(DATA, DATE, 60)).toEqual([
      {
        check: 'data',
        subject: 'web-features',
        change: 'update',
        message: 'web-features 3.40.0 is 91 days old; update to 3.48.0',
      },
    ]);
  });

  it('accepts an installed version within the maximum age', () => {
    expect(checkDataPackage(DATA, DATE, 91)).toEqual([]);
  });

  it('accepts the newest version in range, however old', () => {
    expect(checkDataPackage({ ...DATA, latestInRange: '3.40.0', latest: '3.40.0' }, DATE, 60)).toEqual([]);
  });

  it('accepts an unknown publish date', () => {
    expect(checkDataPackage({ ...DATA, published: '' }, DATE, 60)).toEqual([]);
  });

  it('reports a newer major that the dependent does not accept, once it is older than the maximum age', () => {
    const data = { ...DATA, installed: '3.48.0', latest: '4.0.0', latestPublished: '2026-09-01T00:00:00Z' };

    expect(checkDataPackage(data, DATE, 60)).toEqual([
      {
        check: 'data',
        subject: '@simbo/platform-check',
        change: 'update',
        message:
          '@simbo/platform-check requires web-features ^3.40.0, but 4.0.0 is 91 days old; update @simbo/platform-check',
      },
    ]);
    expect(checkDataPackage(data, DATE, 91)).toEqual([]);
  });
});

describe('describeDataPackage()', () => {
  const registry = {
    versions: ['3.40.0', '3.48.0', '3.49.0-beta.1', '4.0.0'],
    time: { '3.40.0': '2026-09-01T00:00:00Z', '4.0.0': '2026-11-30T00:00:00Z' },
    latest: '4.0.0',
  };
  const installed = { name: 'web-features', version: '3.40.0', range: '^3.40.0', dependent: '@simbo/platform-check' };

  it('finds the newest stable version in range and the latest version', () => {
    expect(describeDataPackage(installed, registry)).toEqual({
      name: 'web-features',
      dependent: '@simbo/platform-check',
      range: '^3.40.0',
      installed: '3.40.0',
      published: '2026-09-01T00:00:00Z',
      latestInRange: '3.48.0',
      latest: '4.0.0',
      latestPublished: '2026-11-30T00:00:00Z',
    });
  });

  it('keeps an installed version newer than the registry knows', () => {
    expect(describeDataPackage({ ...installed, version: '3.50.0' }, registry).latestInRange).toBe('3.50.0');
  });
});

describe('fetchRegistryPackage()', () => {
  const fetchFn = createFetch({
    '@mdn/browser-compat-data': {
      'dist-tags': { latest: '8.1.11' },
      versions: { '8.1.10': {}, '8.1.11': {} },
      time: { '8.1.10': '2026-11-20T00:00:00Z', '8.1.11': '2026-11-26T00:00:00Z' },
    },
  });

  it('reads the versions, publish dates and the latest version', async () => {
    await expect(fetchRegistryPackage('@mdn/browser-compat-data', fetchFn)).resolves.toEqual({
      versions: ['8.1.10', '8.1.11'],
      time: { '8.1.10': '2026-11-20T00:00:00Z', '8.1.11': '2026-11-26T00:00:00Z' },
      latest: '8.1.11',
    });
  });

  it('fails if the registry has no such package', async () => {
    await expect(fetchRegistryPackage('unknown', fetchFn)).rejects.toThrow(
      'Failed to fetch unknown from the npm registry: 404',
    );
  });
});

describe('describeCheckDataPackages()', () => {
  it('describes the installed web-features and browser-compat-data with the ranges of this package', async () => {
    const { default: browserCompatData } = await import('@mdn/browser-compat-data', { with: { type: 'json' } });

    const [webFeatures, mdn] = describeCheckDataPackages(await resolveDataDependencies(), await readOwnManifest());

    expect(webFeatures.name).toBe('web-features');
    expect(webFeatures.range).toMatch(/^\^\d/);
    expect(mdn).toEqual({
      name: '@mdn/browser-compat-data',
      version: browserCompatData.__meta.version,
      range: expect.stringMatching(/^\^\d/) as unknown,
      dependent: '@simbo/platform-check',
    });
  });

  it('describes the data packages of the repository root with its ranges', async () => {
    const fixture = await createFixture();
    try {
      await fixture.write('package.json', {
        name: 'repository',
        version: '0.0.0',
        dependencies: { 'web-features': '^3.0.0' },
        devDependencies: { '@mdn/browser-compat-data': '^8.0.0' },
      });
      await linkPackages(fixture);

      const found = describeCheckDataPackages(
        await resolveDataDependencies({ source: 'repository', root: fixture.root }),
        {
          name: 'repository',
          dependencies: { 'web-features': '^3.0.0' },
          devDependencies: { '@mdn/browser-compat-data': '^8.0.0' },
        },
      );

      expect(found.map(({ name, range, dependent }) => [name, range, dependent])).toEqual([
        ['web-features', '^3.0.0', 'repository'],
        ['@mdn/browser-compat-data', '^8.0.0', 'repository'],
      ]);
    } finally {
      await fixture.cleanup();
    }
  });
});

describe('findBrowserslistDataPackages()', () => {
  const browserslistConfig = resolve(import.meta.dirname, '../../browserslist-config');
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds the data packages of the browserslist that a directory resolves', async () => {
    const found = await findBrowserslistDataPackages([browserslistConfig, browserslistConfig]);

    expect(found.map(({ name, dependent }) => [name, dependent])).toEqual([
      ['baseline-browser-mapping', 'browserslist'],
      ['caniuse-lite', 'browserslist'],
    ]);
  });

  it('follows symbolic links to the directory', async () => {
    await symlink(browserslistConfig, join(fixture.root, 'link'));

    await expect(findBrowserslistDataPackages([join(fixture.root, 'link')])).resolves.toHaveLength(2);
  });

  it('skips directories without browserslist, regardless of NODE_PATH', async () => {
    await fixture.write('package.json', { name: 'a' });

    await expect(findBrowserslistDataPackages([fixture.root, join(fixture.root, 'missing')])).resolves.toEqual([]);
  });
});
