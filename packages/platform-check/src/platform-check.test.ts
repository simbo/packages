import { realpath } from 'node:fs/promises';
import { join } from 'node:path';

import semver from 'semver';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFetch, createFixture, linkPackages, type Fixture } from '../tests/fixture.js';

import { validateConfig } from './config-schema.js';
import { resolveDataDependencies } from './dependencies.js';
import { MissingDependencyError } from './dependency-errors.js';
import { DEFAULT_PRESETS } from './options-schema.js';
import { getPlatform, platformCheck } from './platform-check.js';
import type { FetchFn, Finding } from './platform-check.types.js';

const DATE = new Date('2026-12-01');

const ENGINES = { node: '^24.15.0 || >=26.0.0' };

/**
 * Creates a fetch function whose registry reports the installed data packages
 * as published on a date, with a newer latest version.
 *
 * @param published - The publish date of the installed versions.
 * @returns The fetch function.
 */
async function createRegistryFetch(published: string): Promise<FetchFn> {
  const { webFeatures, browserCompatData } = await resolveDataDependencies();
  const registry = Object.fromEntries(
    [webFeatures, browserCompatData]
      .filter(dependency => dependency !== undefined)
      .map(({ name, version }) => [
        name,
        {
          'dist-tags': { latest: '999.0.0' },
          versions: { [version]: {}, [semver.inc(version, 'patch') ?? version]: {}, '999.0.0': {} },
          time: { [version]: published, '999.0.0': '2026-11-30T00:00:00Z' },
        },
      ]),
  );
  return createFetch(registry);
}

/**
 * Reduces findings to their kind, subject and change.
 *
 * @param findings - The findings.
 * @returns The reduced findings.
 */
const summarize = (findings: Finding[]): string[][] =>
  findings.map(({ check, subject, change }) => [check, subject, change]);

describe('platformCheck()', () => {
  let fixture: Fixture;
  let fetchFn: FetchFn;

  beforeEach(async () => {
    fixture = await createFixture();
    fetchFn = await createRegistryFetch('2026-11-20T00:00:00Z');
    await fixture.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\n');
    await fixture.write('package.json', {
      name: 'root',
      version: '0.0.0',
      private: true,
      engines: ENGINES,
      devDependencies: { '@types/node': '^24.0.0' },
    });
    await fixture.write('packages/lib/package.json', { name: 'lib', version: '1.0.0', engines: ENGINES });
    await fixture.write('.nvmrc', '26.13.1\n');
    await fixture.write('presets/node.json', {
      compilerOptions: { target: 'ES2025', lib: ['ES2025'], resolveJsonModule: true },
    });
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const check = async (options: Parameters<typeof platformCheck>[0] = {}): ReturnType<typeof platformCheck> =>
    platformCheck({
      workingDir: fixture.root,
      date: DATE,
      fetch: fetchFn,
      presets: [{ config: './presets/node.json', platform: 'node' }],
      droppedNodeLines: [{ major: 22, reason: 'dropped early' }],
      ...options,
    });

  it('reports nothing for a current repository', async () => {
    const result = await check();

    expect(result.findings).toEqual([]);
    expect(result.date).toBe('2026-12-01');
    expect(result.node).toEqual({ maintained: [22, 24, 26], activeLts: 26, dropped: [22], lowestVersion: '24.15.0' });
    expect(result.expected.node?.target).toBe(2025);
    expect(result.typescript.esLibs).toContain('es2025.promise');
    expect(result.data.map(({ name }) => name)).toEqual(['@mdn/browser-compat-data']);
  });

  it('loads web-features only for browser environments', async () => {
    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });

    const result = await check();

    expect(result.data.map(({ name }) => name)).toEqual(['web-features', '@mdn/browser-compat-data']);
  });

  it('loads web-features for universal presets', async () => {
    await fixture.write('presets/universal.json', { compilerOptions: { target: 'ES2022', lib: ['ES2022'] } });

    const result = await check({
      presets: [
        { config: './presets/node.json', platform: 'node' },
        { config: './presets/universal.json', platform: 'universal' },
      ],
    });

    expect(result.data.map(({ name }) => name)).toEqual(['web-features', '@mdn/browser-compat-data']);
  });

  it('loads no data packages without environments to check', async () => {
    await linkPackages(fixture, ['typescript']);

    const result = await check({ presets: [], workspaces: false, dependencies: 'repository' });

    expect(result.findings).toEqual([]);
    expect(result.expected).toEqual({});
    expect(result.data).toEqual([]);
  });

  it('tells which environment needs a missing data package', async () => {
    await linkPackages(fixture, ['typescript', '@mdn/browser-compat-data']);
    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });

    await expect(check({ dependencies: 'repository' })).rejects.toThrow(
      `Cannot find web-features from ${fixture.root}, which the check needs for browser targets.`,
    );
  });

  it('checks the Node.js versions of all manifests', async () => {
    await fixture.write('.nvmrc', '24.15.0\n');
    await fixture.write('packages/old/package.json', {
      name: 'old',
      version: '1.0.0',
      private: true,
      engines: { node: '>=20.0.0' },
      devDependencies: { '@types/node': '^20.0.0' },
    });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([
      ['engines', 'packages/old/package.json', 'remove'],
      ['engines', 'packages/old/package.json', 'remove'],
      ['types-node', 'packages/old/package.json', 'raise'],
      ['nvmrc', '.nvmrc', 'update'],
      // The presets follow the lowest supported Node.js version.
      ['lib', './presets/node.json', 'lower'],
      ['target', './presets/node.json', 'lower'],
      ['resolve-json-module', './presets/node.json', 'lower'],
    ]);
  });

  it('expects maintained lines unless they are dropped', async () => {
    const { findings } = await check({ droppedNodeLines: [], nvmrc: false });

    expect(summarize(findings)).toEqual([
      ['engines', 'package.json', 'add'],
      ['types-node', 'package.json', 'lower'],
      ['engines', 'packages/lib/package.json', 'add'],
    ]);
  });

  it('checks the presets in both directions', async () => {
    await fixture.write('presets/node.json', { compilerOptions: { target: 'ESNext', lib: ['ES2024'] } });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([
      ['lib', './presets/node.json', 'raise'],
      ['target', './presets/node.json', 'lower'],
      ['resolve-json-module', './presets/node.json', 'raise'],
    ]);
  });

  it('expects the highest supported LTS line in .nvmrc if the Active LTS line is dropped', async () => {
    await fixture.write('.nvmrc', '24.21.0\n');
    const droppedNodeLines = [
      { major: 22, reason: 'dropped early' },
      { major: 26, reason: 'the runner provides Node.js 24' },
    ];

    const { findings } = await check({ droppedNodeLines });

    expect(findings.filter(finding => finding.check === 'nvmrc')).toEqual([]);

    await fixture.write('.nvmrc', '26.13.1\n');

    expect((await check({ droppedNodeLines })).findings.filter(finding => finding.check === 'nvmrc')).toEqual([
      {
        check: 'nvmrc',
        subject: '.nvmrc',
        change: 'update',
        message: '.nvmrc 26.13.1 is not the highest supported LTS Node.js 24',
      },
    ]);
  });

  it('resolves the default presets from a workspace if the root does not depend on them', async () => {
    await linkPackages(fixture, ['@simbo/tsconfig'], 'packages/lib');

    const result = await check({ presets: undefined });

    expect(result.skippedPresets).toEqual([]);
    expect(Object.keys(result.expected)).toEqual(['node', 'browser', 'universal']);
  });

  it('skips and lists the default presets that nothing resolves', async () => {
    const result = await check({ presets: undefined });

    expect(result.skippedPresets).toEqual(DEFAULT_PRESETS);
    expect(result.findings).toEqual([]);
  });

  it('skips the default presets of a loaded configuration as well', async () => {
    const result = await check({ ...validateConfig({}) });

    expect(result.skippedPresets).toEqual(DEFAULT_PRESETS);
  });

  it('resolves preset paths without the .json extension', async () => {
    await fixture.write('presets/node.json', { compilerOptions: { target: 'ESNext', lib: ['ES2024'] } });

    const { findings } = await check({ presets: [{ config: './presets/node', platform: 'node' }] });

    expect(summarize(findings).filter(([, subject]) => subject === './presets/node')).toEqual([
      ['lib', './presets/node', 'raise'],
      ['target', './presets/node', 'lower'],
      ['resolve-json-module', './presets/node', 'raise'],
    ]);
  });

  it('rejects configured presets that nothing resolves', async () => {
    await expect(check({ presets: [{ config: '@simbo/tsconfig/node', platform: 'node' }] })).rejects.toThrow(
      'Cannot find the TypeScript configuration @simbo/tsconfig/node from the repository root or a workspace',
    );
    await expect(check({ presets: [{ config: './presets/missing.json', platform: 'node' }] })).rejects.toThrow(
      'Cannot find the TypeScript configuration ./presets/missing.json',
    );
  });

  it('loads TypeScript and the data packages from the repository root if requested', async () => {
    await expect(check({ dependencies: 'repository' })).rejects.toThrow(MissingDependencyError);
    await fixture.write('package.json', {
      name: 'root',
      version: '0.0.0',
      private: true,
      engines: ENGINES,
      devDependencies: {
        '@types/node': '^24.0.0',
        '@mdn/browser-compat-data': '^8.0.0',
        typescript: '^6.0.0',
      },
    });
    // Node.js environments need no web-features.
    await linkPackages(fixture, ['typescript', '@mdn/browser-compat-data']);

    const result = await check({ dependencies: 'repository' });

    expect(result.findings).toEqual([]);
    expect(result.typescript.path).toBe(await realpath(join(fixture.root, 'node_modules/typescript')));
    expect(result.data.map(({ name, range, dependent }) => [name, range, dependent])).toEqual([
      ['@mdn/browser-compat-data', '^8.0.0', 'root'],
    ]);
  });

  it('checks private workspaces against their environment, but only for settings ahead of it', async () => {
    await fixture.write('packages/site/package.json', {
      name: 'site',
      version: '0.0.0',
      private: true,
      browserslist: ['defaults'],
    });
    await fixture.write('packages/site/tsconfig.json', {
      compilerOptions: { target: 'ES2020', lib: ['ESNext', 'DOM'] },
    });
    await fixture.write('packages/site/tsconfig.build.json', {
      compilerOptions: { target: 'ES2020', lib: ['ES2020'] },
    });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([['lib', 'packages/site/tsconfig.json', 'lower']]);
    expect(findings[0]?.message).toContain('esnext.');
  });

  it('accepts libs that a workspace may provide', async () => {
    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });
    await fixture.write('packages/site/tsconfig.json', { compilerOptions: { target: 'ES2020', lib: ['ESNext'] } });

    const { findings } = await check({
      libExceptions: [{ workspace: 'packages/site', libs: ['ESNext'], reason: 'polyfilled' }],
    });

    expect(findings).toEqual([]);
  });

  it('skips the workspaces if requested', async () => {
    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });
    await fixture.write('packages/site/tsconfig.json', { compilerOptions: { lib: ['ESNext'] } });

    await expect(check({ workspaces: false })).resolves.toMatchObject({ findings: [] });
  });

  it('reports outdated data packages', async () => {
    fetchFn = await createRegistryFetch('2026-09-01T00:00:00Z');

    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([
      ['data', 'web-features', 'update'],
      ['data', '@mdn/browser-compat-data', 'update'],
    ]);
  });

  it('follows project references and compares Node.js configurations of browser workspaces with Node.js', async () => {
    await fixture.write('packages/site/package.json', { name: 'site', version: '0.0.0', browserslist: ['defaults'] });
    await fixture.write('packages/site/tsconfig.json', {
      files: [],
      references: [{ path: './tsconfig.app.json' }, { path: './tsconfig.node.json' }],
    });
    await fixture.write('packages/site/tsconfig.app.json', { compilerOptions: { target: 'ES2022', lib: ['ESNext'] } });
    await fixture.write('packages/site/tsconfig.node.json', {
      compilerOptions: { target: 'ES2022', lib: ['ES2025'], types: ['node'] },
    });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([['lib', 'packages/site/tsconfig.app.json', 'lower']]);
  });

  it('reports an invalid engines range without failing', async () => {
    await fixture.write('packages/lib/package.json', { name: 'lib', version: '1.0.0', engines: { node: 'latest' } });
    await fixture.write('packages/lib/tsconfig.json', { compilerOptions: { target: 'ESNext' } });

    const { findings } = await check();

    expect(summarize(findings)).toEqual([['engines', 'packages/lib/package.json', 'update']]);
  });

  it('reports configuration entries that no longer apply', async () => {
    const { findings } = await check({
      droppedNodeLines: [
        { major: 22, reason: 'dropped early' },
        { major: 20, reason: 'end of life' },
      ],
      libExceptions: [{ workspace: './packages/lib', libs: ['ESNext'], reason: 'polyfilled' }],
    });

    expect(findings).toEqual([
      {
        check: 'config',
        subject: 'droppedNodeLines',
        change: 'remove',
        message: 'Node.js 20 is no longer maintained; remove it from droppedNodeLines',
      },
      {
        check: 'config',
        subject: 'libExceptions',
        change: 'update',
        message: 'libExceptions names ./packages/lib, which is no workspace path',
      },
    ]);
  });

  it('checks a single package outside a monorepo', async () => {
    const single = await createFixture();
    await single.write('package.json', { name: 'single', version: '1.0.0', engines: ENGINES });
    await single.write('tsconfig.json', { compilerOptions: { target: 'ESNext', lib: ['ES2025'] } });

    try {
      const { findings } = await check({ workingDir: single.root, presets: [] });

      expect(summarize(findings)).toEqual([['target', 'tsconfig.json', 'lower']]);
    } finally {
      await single.cleanup();
    }
  });

  it('checks the nearest package above the working directory outside a monorepo', async () => {
    const single = await createFixture();
    await single.write('package.json', { name: 'single', version: '1.0.0', engines: ENGINES });
    await single.write('tsconfig.json', { compilerOptions: { target: 'ESNext', lib: ['ES2025'] } });
    await single.write('src/index.ts', '');

    try {
      const { findings } = await check({ workingDir: join(single.root, 'src'), presets: [] });

      expect(summarize(findings)).toEqual([['target', 'tsconfig.json', 'lower']]);
    } finally {
      await single.cleanup();
    }
  });

  it('rejects a working directory without a package', async () => {
    const empty = await createFixture();

    try {
      await expect(check({ workingDir: empty.root, presets: [] })).rejects.toThrow(
        `No package.json found in ${empty.root} or above`,
      );
    } finally {
      await empty.cleanup();
    }
  });

  it('requires engines.node for Node.js presets', async () => {
    await fixture.write('package.json', { name: 'root', version: '0.0.0', private: true });
    await fixture.write('packages/lib/package.json', { name: 'lib', version: '1.0.0' });

    await expect(check()).rejects.toThrow('The node environment requires a Node.js version from engines.node');
  });
});

describe('getPlatform()', () => {
  it('derives the environment from the manifest', () => {
    expect(getPlatform({ engines: ENGINES })).toBe('node');
    expect(getPlatform({ browserslist: ['defaults'] })).toBe('browser');
    expect(getPlatform({ engines: ENGINES, browserslist: ['defaults'] })).toBe('universal');
    expect(getPlatform({ engines: {} })).toBeUndefined();
  });
});
