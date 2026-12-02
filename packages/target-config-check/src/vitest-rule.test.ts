import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import type { Target } from './target-config-check.types.js';
import { checkVitestConfig } from './vitest-rule.js';

describe('checkVitestConfig()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  const messages = async (target: Target, files: Record<string, string>): Promise<string[]> => {
    await fixture.write(files);
    return (await checkVitestConfig(fixture.root, target)).map(({ file, message }) => `${file}: ${message}`);
  };

  it('accepts the node environment in the configuration and all inline projects', async () => {
    await expect(
      messages('universal', {
        'vitest.config.mts': [
          'export default defineConfig({',
          "  test: { environment: 'node', projects: ['packages/*', { test: { name: 'scripts', environment: \"node\" } }] },",
          '});',
        ].join('\n'),
      }),
    ).resolves.toEqual([]);
  });

  it('ignores environment properties outside test and in comments', async () => {
    await expect(
      messages('node', {
        'vitest.config.ts': [
          "// environment: 'jsdom'",
          "const define = { environment: 'production' };",
          "export default defineConfig({ define, test: { environment: 'node' } });",
        ].join('\n'),
      }),
    ).resolves.toEqual([]);
  });

  it('resolves the environment from a constant, also in a shorthand property', async () => {
    await expect(
      messages('node', {
        'vitest.config.ts': [
          "const environment = 'node';",
          "const NODE = 'node';",
          'export default { test: { environment, projects: [{ test: { environment: NODE } }] } };',
        ].join('\n'),
      }),
    ).resolves.toEqual([]);
  });

  it('checks the Vite configuration if there is no Vitest configuration', async () => {
    await expect(
      messages('node', { 'vite.config.ts': "export default { test: { environment: 'jsdom' } };" }),
    ).resolves.toEqual(["vite.config.ts: must set `environment: 'node'` for the node target"]);
  });

  it('prefers the Vitest configuration over the Vite configuration', async () => {
    await expect(
      messages('node', {
        'vite.config.js': "export default { test: { environment: 'jsdom' } };",
        'vitest.config.mjs': "export default { test: { environment: 'node' } };",
      }),
    ).resolves.toEqual([]);
  });

  it.each([
    ['an environment from a variable', "let environment = 'node';\nexport default { test: { environment } };"],
    ['another environment', "export default { test: { environment: 'jsdom' } };"],
    [
      'another environment in a project',
      "export default { test: { environment: 'node', projects: [{ test: { environment: 'jsdom' } }] } };",
    ],
    ['no environment', 'export default { test: {} };'],
    ['an environment that is not a string literal', 'export default { test: { environment: process.env.ENV } };'],
  ])('reports %s', async (_, text) => {
    await expect(messages('node', { 'vitest.config.js': text })).resolves.toEqual([
      "vitest.config.js: must set `environment: 'node'` for the node target",
    ]);
  });

  it('does not check browser packages', async () => {
    await expect(
      messages('browser', { 'vitest.config.ts': "export default { test: { environment: 'jsdom' } };" }),
    ).resolves.toEqual([]);
  });

  it('skips a package without a configuration', async () => {
    await expect(messages('node', {})).resolves.toEqual([]);
  });
});
