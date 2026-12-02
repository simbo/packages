import { stripVTControlCharacters } from 'node:util';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFixture, RESULT, type Fixture } from '../tests/fixture.js';

vi.mock('node:console', () => ({
  log: vi.fn(),
}));

vi.mock('@simbo/clirk', () => ({
  clirk: vi.fn(),
}));

vi.mock('@simbo/platform-check', async () => ({
  ...(await vi.importActual<typeof import('@simbo/platform-check')>('@simbo/platform-check')),
  platformCheck: vi.fn(),
}));

const { log } = vi.mocked(await import('node:console'));
const { clirk } = vi.mocked(await import('@simbo/clirk'));
const { platformCheck } = vi.mocked(await import('@simbo/platform-check'));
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
    await fixture.write('platform-check.config.js', 'export default { nvmrc: false };\n');

    await expect(platformCheckCli(fixture.root)).resolves.toBe(0);

    expect(platformCheck).toHaveBeenCalledWith(expect.objectContaining({ nvmrc: false, workingDir: fixture.root }));
    expect(output()[0]).toBe('Using configuration from ./platform-check.config.js');
    expect(output().at(-1)).toBe('✔ Everything is current.');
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
});
