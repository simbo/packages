import { realpath, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { getConfig } from '@simbo/rollup-github-actions-config';
import { rollup } from 'rollup';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { resolveDataDependencies } from '../src/dependencies.js';
import type * as PlatformCheckModule from '../src/index.js';

import { createFetch, createFixture, linkPackages, LOADED_PACKAGES, type Fixture } from './fixture.js';

const PACKAGE_DIRECTORY = join(import.meta.dirname, '..');

const BUNDLE_TIMEOUT = 120_000;

/**
 * Bundles the library as a GitHub Action would.
 *
 * @returns The code of the chunks by file name, the entry chunk `index.js` first.
 */
async function bundleLibrary(): Promise<Map<string, string>> {
  const config = getConfig({ tsconfig: join(PACKAGE_DIRECTORY, 'tsconfig.build.json'), minify: false });
  const bundle = await rollup({ ...config, input: join(PACKAGE_DIRECTORY, 'src/index.ts') });
  try {
    const outputOptions = Array.isArray(config.output) ? config.output[0] : config.output;
    // The TypeScript plugin requires the output inside `outDir`; `generate` writes nothing.
    const { output } = await bundle.generate({ ...outputOptions, dir: join(PACKAGE_DIRECTORY, 'dist') });
    return new Map(output.map(file => [file.fileName, file.type === 'chunk' ? file.code : String(file.source)]));
  } finally {
    await bundle.close();
  }
}

describe('bundle', () => {
  let chunks: Map<string, string>;
  let bundleDirectory: Fixture | undefined;
  let repository: Fixture | undefined;
  let entry: string;

  beforeAll(async () => {
    chunks = await bundleLibrary();
    // The bundle lives apart from any node_modules, like an action.
    bundleDirectory = await createFixture();
    // A package.json marks the chunks as ES modules.
    await bundleDirectory.write('package.json', { type: 'module' });
    for (const [fileName, code] of chunks) await bundleDirectory.write(fileName, code);
    entry = pathToFileURL(join(bundleDirectory.root, 'index.js')).href;
    repository = await createFixture();
    await repository.write('package.json', {
      name: 'repository',
      version: '0.0.0',
      engines: { node: '^24.15.0 || >=26.0.0' },
      // A universal package needs both data packages.
      browserslist: ['defaults'],
      devDependencies: {
        '@mdn/browser-compat-data': '^8.0.0',
        typescript: '^6.0.0',
        'web-features': '^3.0.0',
      },
    });
    await linkPackages(repository);
  }, BUNDLE_TIMEOUT);

  afterAll(async () => {
    await bundleDirectory?.cleanup();
    await repository?.cleanup();
  });

  it('contains neither imports of nor data from the loaded packages', () => {
    for (const code of chunks.values()) {
      for (const name of LOADED_PACKAGES) {
        expect(code).not.toMatch(new RegExp(String.raw`(?:from|import\()\s*['"]${name}['"]`, 'u'));
      }
      expect(code).not.toContain('"__meta"');
    }
  });

  it('runs the check with the packages of the repository root', async () => {
    const { platformCheck } = (await import(entry)) as typeof PlatformCheckModule;
    const { webFeatures, browserCompatData } = await resolveDataDependencies();
    const registry = Object.fromEntries(
      [webFeatures, browserCompatData]
        .filter(dependency => dependency !== undefined)
        .map(({ name, version }) => [
          name,
          {
            'dist-tags': { latest: version },
            versions: { [version]: {} },
            time: { [version]: '2026-11-20T00:00:00Z' },
          },
        ]),
    );

    const result = await platformCheck({
      workingDir: (repository as Fixture).root,
      date: new Date('2026-12-01'),
      fetch: createFetch(registry),
      nvmrc: false,
      dependencies: 'repository',
    });

    expect(result.typescript.path).toBe(await realpath(join((repository as Fixture).root, 'node_modules/typescript')));
    expect(result.data.map(({ name, dependent }) => [name, dependent])).toEqual([
      ['web-features', 'repository'],
      ['@mdn/browser-compat-data', 'repository'],
    ]);
    expect(result.skippedPresets.map(({ config }) => config)).toEqual([
      '@simbo/tsconfig/node',
      '@simbo/tsconfig/browser',
      '@simbo/tsconfig/universal',
    ]);
  });

  it('tells what to install if the repository root lacks a package', async () => {
    const { MissingDependencyError, platformCheck } = (await import(entry)) as typeof PlatformCheckModule;
    const empty = await createFixture();
    try {
      await empty.write('package.json', { name: 'empty', version: '0.0.0' });
      await writeFile(join(empty.root, '.nvmrc'), '24.21.0\n');

      await expect(
        platformCheck({ workingDir: empty.root, fetch: createFetch(), dependencies: 'repository' }),
      ).rejects.toThrow(MissingDependencyError);
    } finally {
      await empty.cleanup();
    }
  });
});
