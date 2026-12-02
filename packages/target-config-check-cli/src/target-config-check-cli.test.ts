import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

import { UserFacingError } from '@simbo/user-facing-error';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, type Fixture } from '../tests/fixture.js';

vi.mock('node:console', () => ({
  log: vi.fn(),
}));

vi.mock('@simbo/clirk', () => ({
  clirk: vi.fn(),
}));

vi.mock('@simbo/target-config-check', async () => {
  const actual = await vi.importActual<typeof import('@simbo/target-config-check')>('@simbo/target-config-check');
  return { ...actual, targetConfigCheck: vi.fn(actual.targetConfigCheck) };
});

const { log } = vi.mocked(await import('node:console'));
const { clirk } = vi.mocked(await import('@simbo/clirk'));
const { targetConfigCheck, TargetConfigFileError } = vi.mocked(await import('@simbo/target-config-check'));
const { targetConfigCheckCli } = await import('./target-config-check-cli.js');

const output = (): string[] => log.mock.calls.map(([line]) => stripVTControlCharacters(String(line)));

const setArgs = (args: Record<string, unknown>): void => {
  clirk.mockResolvedValue({ args: { _: [], ...args } } as unknown as Awaited<ReturnType<typeof clirk>>);
};

const engines = { node: '>=24' };

describe('targetConfigCheckCli()', () => {
  let fixture: Fixture;

  beforeEach(async () => {
    fixture = await createFixture();
    log.mockClear();
    setArgs({});
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  it('returns 0 if every package matches its target', async () => {
    await fixture.write({ 'package.json': { name: 'a', engines, sideEffects: false } });

    await expect(targetConfigCheckCli(fixture.root)).resolves.toBe(0);

    expect(output()).toEqual(['✔ 1 package matches its target.']);
  });

  it('returns 1 and reports the findings', async () => {
    await fixture.write({ 'package.json': { name: 'a', browserslist: ['defaults'] } });

    await expect(targetConfigCheckCli(fixture.root)).resolves.toBe(1);

    expect(output()).toEqual([
      '.',
      '  package.json · `browserslist` must be an array that starts with `extends @simbo/browserslist-config`',
      '  package.json · `sideEffects` must be declared for a public package',
      '',
      '✖ 2 findings in 1 package of 1 checked.',
    ]);
  });

  it('prints the result as JSON', async () => {
    setArgs({ json: true });
    await fixture.write({ 'package.json': { name: 'a', engines, sideEffects: false } });

    await targetConfigCheckCli(fixture.root);

    expect(output()).toHaveLength(1);
    expect(JSON.parse(output()[0] ?? '')).toEqual({
      root: fixture.root,
      workspaces: [{ path: '.', name: 'a', target: 'node', skipped: false }],
      findings: [],
    });
  });

  it('reports a missing manifest to the user', async () => {
    const error = targetConfigCheckCli(fixture.root);

    await expect(error).rejects.toThrow(UserFacingError);
    await expect(error).rejects.toThrow(`The package has no package.json: ${join(fixture.root, 'package.json')}`);
  });

  it('reports an invalid configuration to the user', async () => {
    await fixture.write({ 'package.json': { name: 'a', engines }, 'tsconfig.json': '{ "extends": ' });

    const error = targetConfigCheckCli(fixture.root);

    await expect(error).rejects.toThrow(UserFacingError);
    await expect(error).rejects.toThrow(`Invalid TypeScript configuration ${join(fixture.root, 'tsconfig.json')}`);
  });

  it('reports a file error with its cause', async () => {
    targetConfigCheck.mockRejectedValueOnce(
      new TargetConfigFileError('Failed to parse package.json', {
        path: 'package.json',
        cause: new SyntaxError('Bad.'),
      }),
    );

    const error = targetConfigCheckCli(fixture.root);

    await expect(error).rejects.toThrow(UserFacingError);
    await expect(error).rejects.toThrow('Failed to parse package.json (Bad.)');
  });

  it('passes other errors through', async () => {
    const error = new Error('Unexpected.');
    targetConfigCheck.mockRejectedValueOnce(error);

    await expect(targetConfigCheckCli(fixture.root)).rejects.toBe(error);
  });
});
