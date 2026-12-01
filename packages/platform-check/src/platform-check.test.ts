import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFetch, createFixture, type Fixture } from '../tests/fixture.js';

import { findOwnDataPackages } from './data-packages.js';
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
  const registry = Object.fromEntries(
    (await findOwnDataPackages()).map(({ name, version }) => [
      name,
      { 'dist-tags': { latest: '999.0.0' }, time: { [version]: published } },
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
    expect(result.data.map(({ name }) => name)).toEqual(['web-features', '@mdn/browser-compat-data']);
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

    const { findings } = await check();

    expect(summarize(findings)).toEqual([
      ['data', 'web-features', 'update'],
      ['data', '@mdn/browser-compat-data', 'update'],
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
