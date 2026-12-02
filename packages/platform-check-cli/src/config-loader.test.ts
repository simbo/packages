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

  it('uses the defaults without a configuration file', async () => {
    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBeUndefined();
    expect(config).toMatchObject({ nvmrc: '.nvmrc', droppedNodeLines: [] });
  });

  it('finds a YAML configuration in the root', async () => {
    await fixture.write(
      'platform-check.config.yml',
      'nvmrc: false\ndroppedNodeLines:\n  - major: 22\n    reason: Early.\n',
    );

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./platform-check.config.yml');
    expect(config).toMatchObject({ nvmrc: false, droppedNodeLines: [{ major: 22, reason: 'Early.' }] });
  });

  it('finds a configuration with the .yaml extension', async () => {
    await fixture.write('platform-check.config.yaml', 'maxDataAge: 30\n');

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./platform-check.config.yaml');
    expect(config.maxDataAge).toBe(30);
  });

  it('ignores script configurations in the root', async () => {
    await fixture.write('platform-check.config.ts', 'export default { maxDataAge: 30 };\n');
    await fixture.write('platform-check.config.js', 'export default { maxDataAge: 30 };\n');

    const { path } = await createConfigLoader(fixture.root)();

    expect(path).toBeUndefined();
  });

  it('loads a given configuration file', async () => {
    await fixture.write('config/check.yml', 'workspaces: false\n');

    const { config, path } = await createConfigLoader(fixture.root)('config/check.yml');

    expect(path).toBe('./config/check.yml');
    expect(config.workspaces).toBe(false);
  });

  it('rejects a given script configuration file', async () => {
    await fixture.write('config/check.mjs', 'export default { workspaces: false };\n');

    await expect(createConfigLoader(fixture.root)('config/check.mjs')).rejects.toThrow(
      'The config file must be a YAML file (.yml or .yaml): config/check.mjs',
    );
  });

  it('fails for invalid configurations', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: -1\n');

    await expect(createConfigLoader(fixture.root)()).rejects.toThrow(
      'Failed to parse the config file: ./platform-check.config.yml',
    );
  });
});
