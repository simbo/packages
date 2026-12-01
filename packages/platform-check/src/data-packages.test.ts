import { join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFetch, createFixture, type Fixture } from '../tests/fixture.js';

import {
  checkDataPackage,
  fetchDataPackage,
  findBrowserslistDataPackages,
  findOwnDataPackages,
} from './data-packages.js';

const DATE = new Date('2026-12-01');

describe('checkDataPackage()', () => {
  const data = { name: 'web-features', installed: '3.40.0', latest: '3.48.0', published: '2026-09-01T00:00:00Z' };

  it('reports an installed version older than the maximum age with a newer version', () => {
    expect(checkDataPackage(data, DATE, 60)).toEqual([
      {
        check: 'data',
        subject: 'web-features',
        change: 'update',
        message: 'web-features 3.40.0 is 91 days old; update to 3.48.0',
      },
    ]);
  });

  it('accepts an installed version within the maximum age', () => {
    expect(checkDataPackage(data, DATE, 91)).toEqual([]);
  });

  it('accepts the latest version, however old', () => {
    expect(checkDataPackage({ ...data, latest: '3.40.0' }, DATE, 60)).toEqual([]);
  });

  it('accepts an unknown publish date', () => {
    expect(checkDataPackage({ ...data, published: '' }, DATE, 60)).toEqual([]);
  });
});

describe('fetchDataPackage()', () => {
  const fetchFn = createFetch({
    '@mdn/browser-compat-data': {
      'dist-tags': { latest: '8.1.11' },
      time: { '8.1.10': '2026-11-20T00:00:00Z', '8.1.11': '2026-11-26T00:00:00Z' },
    },
  });

  it('reads the publish date and the latest version', async () => {
    await expect(fetchDataPackage('@mdn/browser-compat-data', '8.1.10', fetchFn)).resolves.toEqual({
      name: '@mdn/browser-compat-data',
      installed: '8.1.10',
      latest: '8.1.11',
      published: '2026-11-20T00:00:00Z',
    });
  });

  it('fails if the registry has no such package', async () => {
    await expect(fetchDataPackage('unknown', '1.0.0', fetchFn)).rejects.toThrow(
      'Failed to fetch unknown from the npm registry: 404',
    );
  });
});

describe('findOwnDataPackages()', () => {
  it('finds the installed web-features and browser-compat-data', async () => {
    const { default: browserCompatData } = await import('@mdn/browser-compat-data', { with: { type: 'json' } });

    const [webFeatures, mdn] = await findOwnDataPackages();

    expect(webFeatures.name).toBe('web-features');
    expect(webFeatures.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(mdn).toEqual({ name: '@mdn/browser-compat-data', version: browserCompatData.__meta.version });
  });
});

describe('findBrowserslistDataPackages()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds the data packages of the browserslist that a directory resolves', async () => {
    const directory = resolve(import.meta.dirname, '../../browserslist-config');

    const found = await findBrowserslistDataPackages([directory, directory]);

    expect(found.map(({ name }) => name)).toEqual(['baseline-browser-mapping', 'caniuse-lite']);
  });

  it('skips directories without browserslist', async () => {
    await fixture.write('package.json', { name: 'a' });

    await expect(findBrowserslistDataPackages([fixture.root, join(fixture.root, 'missing')])).resolves.toEqual([]);
  });
});
