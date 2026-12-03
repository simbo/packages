import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { UserFacingError } from '@simbo/user-facing-error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, RESULT, type Fixture } from '../tests/fixture.js';

vi.mock('node:console', () => ({
  log: vi.fn(),
}));

vi.mock('@simbo/clirk', () => ({
  clirk: vi.fn(),
}));

vi.mock('@simbo/platform-check', async () => {
  const actual = await vi.importActual<typeof import('@simbo/platform-check')>('@simbo/platform-check');
  return { ...actual, loadConfig: vi.fn(actual.loadConfig), platformCheck: vi.fn() };
});

const { log } = vi.mocked(await import('node:console'));
const { clirk } = vi.mocked(await import('@simbo/clirk'));
const { loadConfig, platformCheck } = vi.mocked(await import('@simbo/platform-check'));
const { platformCheckCli } = await import('./platform-check-cli.js');

const output = (): string[] => log.mock.calls.map(([line]) => stripVTControlCharacters(String(line)));

describe('platformCheckCli()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
    log.mockClear();
    clirk.mockResolvedValue({ args: { _: [] } } as unknown as Awaited<ReturnType<typeof clirk>>);
    platformCheck.mockResolvedValue(RESULT);
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('runs the check with the configuration from the root', async () => {
    await fixture.write('platform-check.config.yml', 'nvmrc: false\n');

    await expect(platformCheckCli(fixture.root)).resolves.toBe(0);

    expect(platformCheck).toHaveBeenCalledWith(
      expect.objectContaining({ nvmrc: false, workingDir: fixture.root, dependencies: 'repository' }),
    );
    expect(output()[0]).toBe('Using configuration from ./platform-check.config.yml');
    expect(output().at(-1)).toBe('✔ Everything is current.');
  });

  it('runs from the nearest package above the working directory outside a monorepo', async () => {
    await fixture.write('package.json', '{ "name": "single" }');
    await fixture.write('platform-check.config.yml', 'nvmrc: false\n');
    await fixture.write('src/index.ts', '');

    await expect(platformCheckCli(join(fixture.root, 'src'))).resolves.toBe(0);

    expect(platformCheck).toHaveBeenCalledWith(expect.objectContaining({ nvmrc: false, workingDir: fixture.root }));
  });

  it('returns 1 if there are findings', async () => {
    platformCheck.mockResolvedValue({
      ...RESULT,
      findings: [{ check: 'nvmrc', change: 'update', message: 'm', subject: '.nvmrc' }],
    });

    await expect(platformCheckCli(fixture.root)).resolves.toBe(1);

    expect(output()[0]).toBe('No configuration file found, using the defaults.');
  });

  it('prints the result as JSON', async () => {
    clirk.mockResolvedValue({ args: { _: [], json: true } } as unknown as Awaited<ReturnType<typeof clirk>>);

    await platformCheckCli(fixture.root);

    expect(output()).toHaveLength(1);
    expect(JSON.parse(output()[0] ?? '')).toEqual(RESULT);
  });

  it('loads a given configuration file', async () => {
    clirk.mockResolvedValue({ args: { _: [], config: 'config/check.yml' } } as unknown as Awaited<
      ReturnType<typeof clirk>
    >);
    await fixture.write('config/check.yml', 'workspaces: false\n');

    await platformCheckCli(fixture.root);

    expect(platformCheck).toHaveBeenCalledWith(expect.objectContaining({ workspaces: false }));
    expect(output()[0]).toBe('Using configuration from ./config/check.yml');
  });

  it('reports configuration errors to the user', async () => {
    clirk.mockResolvedValue({ args: { _: [], config: 'check.json' } } as unknown as Awaited<ReturnType<typeof clirk>>);

    const error = platformCheckCli(fixture.root);

    await expect(error).rejects.toThrow(UserFacingError);
    await expect(error).rejects.toThrow('The config file must be a YAML file (.yml or .yaml): check.json');
    expect(platformCheck).not.toHaveBeenCalled();
  });

  it('reports invalid configurations with the cause', async () => {
    await fixture.write('platform-check.config.yml', 'maxDataAge: -1\n');

    const error = platformCheckCli(fixture.root);

    await expect(error).rejects.toThrow(UserFacingError);
    await expect(error).rejects.toThrow(/^Failed to parse the config file: \.\/platform-check\.config\.yml \(.+\)$/s);
  });

  it('passes other errors through', async () => {
    const error = new Error('Unexpected.');
    loadConfig.mockRejectedValueOnce(error);

    await expect(platformCheckCli(fixture.root)).rejects.toBe(error);
  });
});
