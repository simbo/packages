import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { createConfigLoader } from './config-loader.js';

describe('createConfigLoader()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('finds a YAML configuration in the root', async () => {
    await fixture.write('pnpm-license-check.config.yml', 'filters:\n  - ./packages/*\nallow:\n  - MIT\n');

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./pnpm-license-check.config.yml');
    expect(config).toEqual({ allow: ['MIT'], filters: ['./packages/*'], exceptions: [] });
  });

  it('finds a TypeScript configuration in the root', async () => {
    await fixture.write('pnpm-license-check.config.ts', "export default { allow: ['ISC' as const] };\n");

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./pnpm-license-check.config.ts');
    expect(config.allow).toEqual(['ISC']);
  });

  it('loads a given configuration file', async () => {
    await fixture.write('config/licenses.mjs', "export default { allow: ['MIT'], filters: ['app'] };\n");

    const { config, path } = await createConfigLoader(fixture.root)('config/licenses.mjs');

    expect(path).toBe('./config/licenses.mjs');
    expect(config.filters).toEqual(['app']);
  });

  it('fails without a configuration file', async () => {
    await expect(createConfigLoader(fixture.root)()).rejects.toMatchObject({
      name: 'UserFacingError',
      message: 'No configuration file found.',
    });
  });

  it('fails for an empty configuration file', async () => {
    await fixture.write('licenses.yml', '');

    await expect(createConfigLoader(fixture.root)('licenses.yml')).rejects.toThrow(
      'The config file is empty: licenses.yml',
    );
  });

  it('fails for invalid configurations', async () => {
    await fixture.write('pnpm-license-check.config.yml', 'allow:\n  - MIT OR ISC\n');

    await expect(createConfigLoader(fixture.root)()).rejects.toThrow(
      'Failed to parse the config file: ./pnpm-license-check.config.yml',
    );
  });
});
