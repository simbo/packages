import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { afterEach, describe, expect, test } from 'vitest';

import { checkTargets, checkWorkspaceTarget, getTarget } from './check-targets.js';

/**
 * @type {string[]}
 */
const directories = [];
afterEach(async () => {
  await Promise.all(
    directories.splice(0).map(async directory => {
      await rm(directory, { recursive: true, force: true });
    }),
  );
});

/**
 * Creates a temporary directory with files outside the repository.
 *
 * @param {Record<string, string | object>} files - File contents by path; objects are written as JSON.
 * @returns {Promise<string>} The directory.
 */
async function fixture(files) {
  const directory = await mkdtemp(join(tmpdir(), 'check-targets-test-'));
  directories.push(directory);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(directory, path)), { recursive: true });
    await writeFile(join(directory, path), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return directory;
}

const engines = { node: '^24.15.0 || >=26.0.0' };
const browserslist = ['extends @simbo/browserslist-config'];

/**
 * Builds the configuration files of a workspace for a target.
 *
 * @param {string} target - The target of the presets and configurations.
 * @param {string} environment - The Vitest environment.
 * @returns {Record<string, string | object>} The configuration files.
 */
function configurations(target, environment = 'node') {
  return {
    'tsconfig.json': `{\n  // comments are allowed\n  "extends": "@simbo/tsconfig/${target}",\n}\n`,
    'tsconfig.build.json': { extends: './tsconfig.json', include: ['src'] },
    'eslint.config.ts': `export default defineConfig([{ extends: [configs.${target}.recommended] }]);\n`,
    'vitest.config.ts': `export default defineConfig({ test: { environment: '${environment}' } });\n`,
  };
}

describe('getTarget()', () => {
  test.each([
    [{ engines }, 'node'],
    [{ browserslist }, 'browser'],
    [{ engines, browserslist }, 'universal'],
    [{}, undefined],
    [{ engines: { npm: '>=10' } }, undefined],
  ])('derives the target of %j', (manifest, target) => {
    expect(getTarget(manifest)).toBe(target);
  });
});

describe('checkWorkspaceTarget()', () => {
  test.each([
    ['node', { engines }],
    ['universal', { engines, browserslist, sideEffects: false }],
    ['browser', { browserslist, sideEffects: false }],
  ])('accepts a %s workspace with matching configurations', async (target, manifest) => {
    const directory = await fixture({ 'package.json': manifest, ...configurations(target) });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test.each(['vite', 'vue'])('accepts a browser workspace with the %s configuration', async preset => {
    const directory = await fixture({
      'package.json': { browserslist, sideEffects: false },
      ...configurations('browser'),
      'tsconfig.json': { extends: `@simbo/tsconfig/${preset}` },
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('reports the Vue configuration in a universal workspace', async () => {
    const directory = await fixture({
      'package.json': { engines, browserslist, sideEffects: false },
      'tsconfig.json': { extends: '@simbo/tsconfig/vue' },
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      'tsconfig.json must extend @simbo/tsconfig/universal (found @simbo/tsconfig/vue)',
    ]);
  });

  test('accepts a browser workspace with any Vitest environment', async () => {
    const directory = await fixture({
      'package.json': { browserslist, sideEffects: false },
      ...configurations('browser', 'happy-dom'),
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('accepts a variation of the shared Browserslist configuration with additional queries', async () => {
    const directory = await fixture({
      'package.json': { browserslist: ['extends @simbo/browserslist-config/legacy', 'not dead'], sideEffects: false },
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('skips configuration files that a workspace does not have', async () => {
    const directory = await fixture({ 'package.json': { engines } });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('reports a workspace without a target', async () => {
    const directory = await fixture({ 'package.json': {} });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      'declares neither `engines.node` nor `browserslist` in package.json',
    ]);
  });

  test('reports configurations of another target', async () => {
    const directory = await fixture({
      'package.json': { engines, browserslist, sideEffects: false },
      ...configurations('node', 'jsdom'),
      'tsconfig.build.json': { extends: '@simbo/tsconfig/browser' },
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      'tsconfig.json must extend @simbo/tsconfig/universal (found @simbo/tsconfig/node)',
      'tsconfig.build.json must extend @simbo/tsconfig/universal (found @simbo/tsconfig/browser)',
      'eslint.config.ts must use only the universal configurations of @simbo/eslint-config (found node)',
      "vitest.config.ts must set `environment: 'node'` for the universal target",
    ]);
  });

  test('follows a relative extends into a local configuration', async () => {
    const directory = await fixture({
      'package.json': { engines },
      'tsconfig.json': { extends: './tsconfig.shared' },
      'tsconfig.shared.json': { extends: '@simbo/tsconfig/browser' },
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      'tsconfig.json must extend @simbo/tsconfig/node (found @simbo/tsconfig/browser)',
    ]);
  });

  test('reports mixed and missing configurations', async () => {
    const directory = await fixture({
      'package.json': { engines },
      'tsconfig.json': { extends: '@simbo/tsconfig/base' },
      'eslint.config.ts': 'export default [...configs.node.recommended, ...unicornConfigs.browser.recommended];\n',
      'vitest.config.ts': 'export default defineConfig({ test: {} });\n',
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      'tsconfig.json must extend @simbo/tsconfig/node',
      'eslint.config.ts must use only the node configurations of @simbo/eslint-config (found node, browser)',
      "vitest.config.ts must set `environment: 'node'` for the node target",
    ]);
  });

  test.each([
    ['universal', { engines, browserslist }],
    ['browser', { browserslist }],
  ])('reports a %s workspace without sideEffects', async (target, manifest) => {
    const directory = await fixture({ 'package.json': manifest });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      `\`sideEffects\` must be declared in package.json for the ${target} target`,
    ]);
  });

  test.each([true, ['*.css']])('accepts sideEffects %j for a browser workspace that ships CSS', async sideEffects => {
    const directory = await fixture({ 'package.json': { browserslist, sideEffects } });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('does not require sideEffects for a node workspace', async () => {
    const directory = await fixture({ 'package.json': { engines } });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([]);
  });

  test('reports a Browserslist configuration that does not extend the shared one', async () => {
    const directory = await fixture({
      'package.json': { browserslist: ['defaults'], sideEffects: false },
      '.browserslistrc': 'defaults\n',
    });
    await expect(checkWorkspaceTarget(directory)).resolves.toEqual([
      '`browserslist` must be an array that starts with `extends @simbo/browserslist-config`',
      'declare `browserslist` in package.json instead of .browserslistrc',
    ]);
  });
});

describe('checkTargets()', () => {
  test('checks the public workspaces of a monorepo', async () => {
    const root = await fixture({
      'package.json': { name: 'root', private: true },
      'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'packages/a/package.json': { name: '@scope/a', version: '1.0.0', description: 'A workspace.', engines },
      'packages/a/README.md': '# A\n',
      'packages/b/package.json': {
        name: '@scope/b',
        version: '1.0.0',
        description: 'A workspace.',
        browserslist: ['defaults'],
        sideEffects: false,
      },
      'packages/b/README.md': '# B\n',
      'packages/private/package.json': {
        name: 'private',
        version: '1.0.0',
        description: 'A workspace.',
        private: true,
      },
      'packages/private/README.md': '# Private\n',
    });
    await expect(checkTargets(join(root, 'packages/a'))).resolves.toEqual({
      checked: 2,
      problems: ['packages/b: `browserslist` must be an array that starts with `extends @simbo/browserslist-config`'],
    });
  });

  test('accepts the workspaces of this repository', async () => {
    const { problems } = await checkTargets(resolve(import.meta.dirname, '..'));
    expect(problems).toEqual([]);
  });
});
