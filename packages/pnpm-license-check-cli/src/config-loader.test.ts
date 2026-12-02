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

  it('finds a configuration with the .yaml extension in the root', async () => {
    await fixture.write('pnpm-license-check.config.yaml', 'allow:\n  - ISC\n');

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./pnpm-license-check.config.yaml');
    expect(config.allow).toEqual(['ISC']);
  });

  it('ignores JavaScript and TypeScript configurations', async () => {
    await fixture.write('pnpm-license-check.config.js', "export default { allow: ['MIT'] };\n");
    await fixture.write('pnpm-license-check.config.ts', "export default { allow: ['MIT'] };\n");

    await expect(createConfigLoader(fixture.root)()).rejects.toThrow('No configuration file found.');
  });

  it('loads a given configuration file', async () => {
    await fixture.write('config/licenses.yml', 'allow:\n  - MIT\nfilters:\n  - app\n');

    const { config, path } = await createConfigLoader(fixture.root)('config/licenses.yml');

    expect(path).toBe('./config/licenses.yml');
    expect(config.filters).toEqual(['app']);
  });

  it('rejects a given configuration file that is not YAML', async () => {
    await fixture.write('licenses.mjs', "export default { allow: ['MIT'] };\n");

    await expect(createConfigLoader(fixture.root)('licenses.mjs')).rejects.toThrow(
      'The config file must be a YAML file (.yml or .yaml): licenses.mjs',
    );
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
