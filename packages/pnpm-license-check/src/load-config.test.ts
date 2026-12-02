import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createPnpmProject, type PnpmProject } from '../tests/pnpm-project.js';

import { loadConfig } from './load-config.js';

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

  it('loads a given file relative to the working directory', async () => {
    await project.write('config/licenses.yml', 'allow:\n  - MIT\nfilters:\n  - app\n');

    await expect(loadConfig({ cwd: project.root, file: 'config/licenses.yml' })).resolves.toMatchObject({
      config: { filters: ['app'] },
      path: './config/licenses.yml',
    });
  });

  it('ignores JavaScript and TypeScript configurations', async () => {
    await project.write('pnpm-license-check.config.js', "export default { allow: ['MIT'] };\n");
    await project.write('pnpm-license-check.config.ts', "export default { allow: ['MIT'] };\n");

    await expect(loadConfig({ cwd: project.root })).rejects.toMatchObject({
      name: 'UserFacingError',
      message: 'No configuration file found.',
      hint: 'Create pnpm-license-check.config.yml with the allowed licenses.',
    });
  });

  it('rejects a given file that is not YAML', async () => {
    await project.write('licenses.mjs', "export default { allow: ['MIT'] };\n");

    await expect(loadConfig({ cwd: project.root, file: 'licenses.mjs' })).rejects.toThrow(
      'The config file must be a YAML file (.yml or .yaml): licenses.mjs',
    );
  });

  it('fails for a given file that does not exist', async () => {
    await expect(loadConfig({ cwd: project.root, file: 'missing.yml' })).rejects.toThrow('ENOENT');
  });

  it('fails for an empty file', async () => {
    await project.write('licenses.yml', '');

    await expect(loadConfig({ cwd: project.root, file: 'licenses.yml' })).rejects.toThrow(
      'The config file is empty: ./licenses.yml',
    );
  });

  it('fails for invalid configurations', async () => {
    await project.write('pnpm-license-check.config.yml', 'allow:\n  - MIT OR ISC\n');

    await expect(loadConfig({ cwd: project.root })).rejects.toMatchObject({
      name: 'UserFacingError',
      message: expect.stringContaining('Failed to parse the config file: ./pnpm-license-check.config.yml') as string,
    });
  });
});
