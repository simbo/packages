import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { PnpmError } from '@simbo/pnpm-license-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

vi.mock('node:console', () => ({
  log: vi.fn(),
}));

vi.mock('@simbo/clirk', () => ({
  clirk: vi.fn(),
}));

vi.mock('@simbo/pnpm-license-check', async () => ({
  ...(await vi.importActual<typeof import('@simbo/pnpm-license-check')>('@simbo/pnpm-license-check')),
  pnpmLicensesList: vi.fn(),
}));

const { log } = vi.mocked(await import('node:console'));
const { clirk } = vi.mocked(await import('@simbo/clirk'));
const { pnpmLicensesList } = vi.mocked(await import('@simbo/pnpm-license-check'));
const { pnpmLicenseCheckCli } = await import('./pnpm-license-check-cli.js');

const output = (): string[] => log.mock.calls.map(([line]) => stripVTControlCharacters(String(line)));

const args = (value: Record<string, unknown>): Awaited<ReturnType<typeof clirk>> =>
  ({ args: { _: [], ...value } }) as unknown as Awaited<ReturnType<typeof clirk>>;

describe('pnpmLicenseCheckCli()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
    await fixture.write(
      'pnpm-license-check.config.yml',
      'filters:\n  - ./packages/*\nallow:\n  - MIT\nexceptions:\n  - name: b\n    range: ^1.0.0\n    reason: Approved.\n',
    );
    log.mockClear();
    clirk.mockResolvedValue(args({}));
    pnpmLicensesList.mockResolvedValue({
      MIT: [{ name: 'a', versions: ['1.0.0'], license: 'MIT' }],
      'GPL-3.0-only': [{ name: 'b', versions: ['1.2.0'], license: 'GPL-3.0-only' }],
    });
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('checks the production dependencies with the configuration from the root', async () => {
    await expect(pnpmLicenseCheckCli(fixture.root)).resolves.toBe(0);

    expect(pnpmLicensesList).toHaveBeenCalledWith({ cwd: fixture.root, filters: ['./packages/*'], prod: true });
    expect(output()[0]).toBe('Using configuration from ./pnpm-license-check.config.yml');
    expect(output().at(-1)).toBe('✔ All 2 package versions have allowed licenses (1 by exception).');
  });

  it('runs from the nearest package above the working directory outside a monorepo', async () => {
    await fixture.write('package.json', '{ "name": "single" }');
    await fixture.write('src/index.ts', '');

    await expect(pnpmLicenseCheckCli(join(fixture.root, 'src'))).resolves.toBe(0);

    expect(pnpmLicensesList).toHaveBeenCalledWith(expect.objectContaining({ cwd: fixture.root }));
    expect(output()[0]).toBe('Using configuration from ./pnpm-license-check.config.yml');
  });

  it('replaces the filters of the configuration with the arguments', async () => {
    clirk.mockResolvedValue(args({ filter: ['app', 'lib'] }));

    await pnpmLicenseCheckCli(fixture.root);

    expect(pnpmLicensesList).toHaveBeenCalledWith(expect.objectContaining({ filters: ['app', 'lib'] }));
  });

  it('fails without a configuration file', async () => {
    await fixture.cleanup();
    fixture = await createFixture();

    await expect(pnpmLicenseCheckCli(fixture.root)).rejects.toMatchObject({
      name: 'UserFacingError',
      message: 'No configuration file found: pnpm-license-check.config.yml or pnpm-license-check.config.yaml',
    });
    expect(pnpmLicensesList).not.toHaveBeenCalled();
  });

  it('loads a given configuration file', async () => {
    await fixture.write('licenses.yml', 'allow:\n  - GPL-3.0-only\n');
    clirk.mockResolvedValue(args({ config: 'licenses.yml' }));

    await expect(pnpmLicenseCheckCli(fixture.root)).resolves.toBe(1);

    expect(pnpmLicensesList).toHaveBeenCalledWith(expect.objectContaining({ filters: [] }));
    expect(output()).toContain('  a@1.0.0 MIT (not allowed)');
  });

  it('returns 1 if there are stale exceptions', async () => {
    pnpmLicensesList.mockResolvedValue({ MIT: [{ name: 'a', versions: ['1.0.0'], license: 'MIT' }] });

    await expect(pnpmLicenseCheckCli(fixture.root)).resolves.toBe(1);

    expect(output()).toContain('  b@^1.0.0 (matches no package: Approved.)');
  });

  it('fails with a user-facing error and its cause for an invalid configuration', async () => {
    await fixture.write('pnpm-license-check.config.yml', 'allow: []\n');

    await expect(pnpmLicenseCheckCli(fixture.root)).rejects.toMatchObject({
      name: 'UserFacingError',
      message: expect.stringContaining('Failed to parse the config file: ./pnpm-license-check.config.yml (') as string,
    });
  });

  it('fails if pnpm lists no package versions', async () => {
    pnpmLicensesList.mockResolvedValue({});

    await expect(pnpmLicenseCheckCli(fixture.root)).rejects.toMatchObject({
      name: 'UserFacingError',
      message: 'pnpm listed no package versions.',
      hint: 'Check that the filters select workspaces with production dependencies.',
    });
  });

  it('asks for filters if pnpm lists no package versions without filters', async () => {
    await fixture.write('licenses.yml', 'allow:\n  - MIT\n');
    clirk.mockResolvedValue(args({ config: 'licenses.yml' }));
    pnpmLicensesList.mockResolvedValue({});

    await expect(pnpmLicenseCheckCli(fixture.root)).rejects.toMatchObject({
      hint: 'Configure filters that select the workspaces to check.',
    });
  });

  it('fails with a user-facing error if pnpm fails', async () => {
    pnpmLicensesList.mockRejectedValue(new PnpmError('No workspace matches the filters: ./nope', { args: [] }));

    await expect(pnpmLicenseCheckCli(fixture.root)).rejects.toMatchObject({
      name: 'UserFacingError',
      message: 'Failed to list the licenses with pnpm (No workspace matches the filters: ./nope)',
    });
  });
});
