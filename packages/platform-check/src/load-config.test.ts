import { ConfigError } from '@simbo/yaml-config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

import { loadConfig } from './load-config.js';

/**
 * Returns the configuration error that a promise rejects with.
 *
 * @param promise - The promise to settle.
 * @returns The configuration error.
 */
async function rejection(promise: Promise<unknown>): Promise<ConfigError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigError);
    return error as ConfigError;
  }
  throw new Error('Expected a rejection.');
}

describe('loadConfig()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('uses the defaults without a configuration file', async () => {
    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBeUndefined();
    expect(config).toMatchObject({ nvmrc: '.nvmrc', droppedNodeLines: [], workspaces: true, maxDataAge: 60 });
  });

  it('finds a YAML configuration in the directory', async () => {
    await fixture.write(
      'platform-check.config.yml',
      'nvmrc: false\ndroppedNodeLines:\n  - major: 22\n    reason: Early.\n',
    );

    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBe('./platform-check.config.yml');
    expect(config).toMatchObject({ nvmrc: false, droppedNodeLines: [{ major: 22, reason: 'Early.' }] });
  });

  it('finds a configuration with the .yaml extension', async () => {
    await fixture.write('platform-check.config.yaml', 'maxDataAge: 30\n');

    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBe('./platform-check.config.yaml');
    expect(config.maxDataAge).toBe(30);
  });

  it('prefers the .yml extension', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: 10\n');
    await fixture.write('platform-check.config.yaml', 'maxDataAge: 20\n');

    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBe('./platform-check.config.yml');
    expect(config.maxDataAge).toBe(10);
  });

  it('ignores script configurations and directories', async () => {
    await fixture.write('platform-check.config.ts', 'export default { maxDataAge: 30 };\n');
    await fixture.write('platform-check.config.js', 'export default { maxDataAge: 30 };\n');
    await fixture.write('platform-check.config.yml/file.txt', '');

    const { path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBeUndefined();
  });

  it('searches neither parent nor child directories', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: 30\n');
    await fixture.write('sub/dir/platform-check.config.yml', 'maxDataAge: 30\n');

    await expect(loadConfig({ cwd: `${fixture.root}/sub` })).resolves.toMatchObject({ path: undefined });
  });

  it.each([
    ['comments', '# No options yet.\n\n  # maxDataAge: 30\n'],
    ['a document marker and comments', '---\n# No options yet.\n...\n'],
    ['Windows line endings and indented comments', '# No options yet.\r\n\r\n  # maxDataAge: 30\r\n'],
  ])('uses the defaults for a configuration file with only %s', async (_, content) => {
    await fixture.write('platform-check.config.yml', content);

    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBe('./platform-check.config.yml');
    expect(config).toMatchObject({ nvmrc: '.nvmrc', maxDataAge: 60 });
  });

  it('loads options after comments', async () => {
    await fixture.write('platform-check.config.yml', '# Options\n---\nmaxDataAge: 30 # days\n');

    await expect(loadConfig({ cwd: fixture.root })).resolves.toMatchObject({ config: { maxDataAge: 30 } });
  });

  it('uses the defaults for an empty configuration file', async () => {
    await fixture.write('platform-check.config.yml', '\n  \n');

    const { config, path } = await loadConfig({ cwd: fixture.root });

    expect(path).toBe('./platform-check.config.yml');
    expect(config).toMatchObject({ nvmrc: '.nvmrc', maxDataAge: 60 });
  });

  it('loads a given configuration file relative to the directory', async () => {
    await fixture.write('config/check.YAML', 'workspaces: false\n');
    await fixture.write('platform-check.config.yml', 'workspaces: true\n');

    const { config, path } = await loadConfig({ cwd: fixture.root, file: 'config/check.YAML' });

    expect(path).toBe('./config/check.YAML');
    expect(config.workspaces).toBe(false);
  });

  it('loads a given absolute configuration file', async () => {
    await fixture.write('config/check.yml', 'workspaces: false\n');

    const { config, path } = await loadConfig({ cwd: fixture.root, file: `${fixture.root}/config/check.yml` });

    expect(path).toBe('./config/check.yml');
    expect(config.workspaces).toBe(false);
  });

  it('rejects a given file that is not YAML', async () => {
    await fixture.write('config/check.mjs', 'export default { workspaces: false };\n');

    const error = await rejection(loadConfig({ cwd: fixture.root, file: 'config/check.mjs' }));

    expect(error.message).toBe('The config file must be a YAML file (.yml or .yaml): config/check.mjs');
    expect(error.path).toBe('./config/check.mjs');
    expect(error.cause).toBeUndefined();
  });

  it('fails for a given file that does not exist', async () => {
    const error = await rejection(loadConfig({ cwd: fixture.root, file: 'missing.yml' }));

    expect(error.message).toBe('The config file was not found: missing.yml');
    expect(error.path).toBe('./missing.yml');
    expect(error.cause).toBeUndefined();
  });

  it('fails for invalid options', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: -1\n');

    const error = await rejection(loadConfig({ cwd: fixture.root }));

    expect(error.message).toBe('Failed to parse the config file: ./platform-check.config.yml');
    expect(error.path).toBe('./platform-check.config.yml');
    expect(error.cause).toHaveProperty('name', 'ZodValidationError');
  });

  it('fails for options that only the caller sets', async () => {
    await fixture.write('platform-check.config.yml', 'workingDir: /\n');

    await expect(loadConfig({ cwd: fixture.root })).rejects.toThrow(
      'Failed to parse the config file: ./platform-check.config.yml',
    );
  });

  it('fails for invalid YAML', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: [\n');

    const error = await rejection(loadConfig({ cwd: fixture.root }));

    expect(error.message).toBe('Failed to parse the config file: ./platform-check.config.yml');
    expect(error.cause).toHaveProperty('name', 'YAMLParseError');
  });

  it('searches the current working directory by default', async () => {
    await expect(loadConfig()).resolves.toMatchObject({ config: { maxDataAge: 60 } });
  });
});
