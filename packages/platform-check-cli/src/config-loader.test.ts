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

  it('finds a TypeScript configuration in the root', async () => {
    await fixture.write('platform-check.config.ts', 'export default { nvmrc: false as const, maxDataAge: 30 };\n');

    const { config, path } = await createConfigLoader(fixture.root)();

    expect(path).toBe('./platform-check.config.ts');
    expect(config).toMatchObject({ nvmrc: false, maxDataAge: 30 });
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

  it('loads a given configuration file', async () => {
    await fixture.write('config/check.mjs', 'export default { workspaces: false };\n');

    const { config, path } = await createConfigLoader(fixture.root)('config/check.mjs');

    expect(path).toBe('./config/check.mjs');
    expect(config.workspaces).toBe(false);
  });

  it('fails for invalid configurations', async () => {
    await fixture.write('platform-check.config.js', 'export default { maxDataAge: -1 };\n');

    await expect(createConfigLoader(fixture.root)()).rejects.toThrow(
      'Failed to parse the config file: ./platform-check.config.js',
    );
  });
});
