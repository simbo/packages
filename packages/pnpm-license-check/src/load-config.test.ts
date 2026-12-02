import { ConfigError } from '@simbo/yaml-config';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createPnpmProject, type PnpmProject } from '../tests/pnpm-project.js';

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
  let project: PnpmProject;

  beforeEach(async () => {
    project = await createPnpmProject();
  });

  afterEach(async () => {
    await project.cleanup();
  });

  it('finds a configuration in the working directory and applies the defaults', async () => {
    await project.write('pnpm-license-check.config.yml', 'allow:\n  - MIT\n');

    await expect(loadConfig({ cwd: project.root })).resolves.toEqual({
      config: { allow: ['MIT'], exceptions: [], filters: [] },
      path: './pnpm-license-check.config.yml',
    });
  });

  it('finds a configuration with the .yaml extension', async () => {
    const content = [
      'filters:',
      '  - ./packages/*',
      'allow:',
      '  - ISC',
      'exceptions:',
      '  - name: a',
      '    range: ^1.0.0',
      '    reason: Approved.',
      '',
    ].join('\n');
    await project.write('pnpm-license-check.config.yaml', content);

    await expect(loadConfig({ cwd: project.root })).resolves.toEqual({
      config: {
        allow: ['ISC'],
        filters: ['./packages/*'],
        exceptions: [{ name: 'a', range: '^1.0.0', reason: 'Approved.' }],
      },
      path: './pnpm-license-check.config.yaml',
    });
  });

  it('prefers the .yml file', async () => {
    await project.write('pnpm-license-check.config.yml', 'allow:\n  - MIT\n');
    await project.write('pnpm-license-check.config.yaml', 'allow:\n  - ISC\n');

    await expect(loadConfig({ cwd: project.root })).resolves.toMatchObject({ config: { allow: ['MIT'] } });
  });

  it('loads a given file relative to the working directory, whatever the case of its extension', async () => {
    await project.write('config/licenses.YML', 'allow:\n  - MIT\nfilters:\n  - app\n');

    await expect(loadConfig({ cwd: project.root, file: 'config/licenses.YML' })).resolves.toMatchObject({
      config: { filters: ['app'] },
      path: './config/licenses.YML',
    });
  });

  it('fails without a configuration file and ignores JavaScript and TypeScript files', async () => {
    await project.write('pnpm-license-check.config.js', "export default { allow: ['MIT'] };\n");
    await project.write('pnpm-license-check.config.ts', "export default { allow: ['MIT'] };\n");

    const error = await rejection(loadConfig({ cwd: project.root }));

    expect(error.message).toBe(
      'No configuration file found: pnpm-license-check.config.yml or pnpm-license-check.config.yaml',
    );
    expect(error.path).toBe('./pnpm-license-check.config.yml');
  });

  it('rejects a given file that is not YAML', async () => {
    await project.write('licenses.mjs', "export default { allow: ['MIT'] };\n");

    const error = await rejection(loadConfig({ cwd: project.root, file: 'licenses.mjs' }));

    expect(error.message).toBe('The config file must be a YAML file (.yml or .yaml): licenses.mjs');
    expect(error.path).toBe('./licenses.mjs');
  });

  it('fails for a given file that does not exist', async () => {
    const error = await rejection(loadConfig({ cwd: project.root, file: 'missing.yml' }));

    expect(error.message).toBe('The config file was not found: missing.yml');
  });

  it('fails for an empty file, which has no allowed licenses', async () => {
    await project.write('licenses.yml', '');

    const error = await rejection(loadConfig({ cwd: project.root, file: 'licenses.yml' }));

    expect(error.message).toBe('Failed to parse the config file: ./licenses.yml');
  });

  it('reports the missing allowed licenses for a file with only comments', async () => {
    await project.write('pnpm-license-check.config.yml', '# allow:\r\n#   - MIT\r\n---\r\n');

    const error = await rejection(loadConfig({ cwd: project.root }));

    expect(error.message).toBe('Failed to parse the config file: ./pnpm-license-check.config.yml');
    expect(String(error.cause)).toContain('allow');
    expect(String(error.cause)).not.toContain('YAML');
  });

  it('loads options after comments', async () => {
    await project.write('pnpm-license-check.config.yml', '# Allowed licenses\nallow:\n  - MIT\n');

    await expect(loadConfig({ cwd: project.root })).resolves.toMatchObject({ config: { allow: ['MIT'] } });
  });

  it('fails for invalid YAML and invalid configurations with the cause', async () => {
    await project.write('pnpm-license-check.config.yml', 'allow:\n  - MIT OR ISC\n');
    await project.write('broken.yml', 'allow: [MIT\n');

    const invalid = await rejection(loadConfig({ cwd: project.root }));
    const broken = await rejection(loadConfig({ cwd: project.root, file: 'broken.yml' }));

    expect(invalid.message).toBe('Failed to parse the config file: ./pnpm-license-check.config.yml');
    expect(String(invalid.cause)).toContain('Expected an SPDX identifier without AND or OR');
    expect(broken.cause).toBeInstanceOf(Error);
  });
});
