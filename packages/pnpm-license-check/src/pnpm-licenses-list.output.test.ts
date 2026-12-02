import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('node:child_process', () => ({
  execFile: vi.fn(),
}));

const { execFile } = vi.mocked(await import('node:child_process'));
const { pnpmLicensesList } = await import('./pnpm-licenses-list.js');

/**
 * Lets the mocked `execFile` call back with an error or standard output.
 *
 * @param error - The error, if any.
 * @param stdout - The standard output.
 * @param stderr - The standard error output.
 */
function respond(error: unknown, stdout = '', stderr = ''): void {
  execFile.mockImplementation(((...args: unknown[]) => {
    const callback = args.at(-1) as (error: unknown, result: { stdout: string; stderr: string }) => void;
    callback(error, { stdout, stderr });
  }) as unknown as typeof execFile);
}

describe('pnpmLicensesList() with unexpected output', () => {
  beforeEach(() => {
    execFile.mockReset();
  });

  it('fails with the output of pnpm if it is no JSON', async () => {
    respond(null, '[WARN] something\n{}\n', ' more \n');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: 'pnpm licenses list --json --prod returned no valid JSON:\n[WARN] something\n{}\nmore',
      stderr: 'more',
    });
  });

  it('shortens long output in messages', async () => {
    respond(null, 'x'.repeat(600));

    await expect(pnpmLicensesList()).rejects.toThrow(`returned no valid JSON:\n${'x'.repeat(500)}…`);
  });

  it('fails without output', async () => {
    respond(null);

    await expect(pnpmLicensesList()).rejects.toThrow(/returned no valid JSON$/);
  });

  it('fails if the output has an unexpected format', async () => {
    respond(null, '{"MIT":[{"name":"a","version":"1.0.0","license":"MIT"}]}');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: expect.stringContaining('Unexpected format of the pnpm licenses report') as string,
    });
  });

  it('fails if pnpm is terminated', async () => {
    respond(Object.assign(new Error('killed'), { signal: 'SIGTERM', stderr: '' }));

    await expect(pnpmLicensesList({ filters: ['app'] })).rejects.toThrow(
      'pnpm ls --json --depth=-1 --filter=app failed (terminated by SIGTERM)',
    );
  });

  it('quotes arguments with special characters in messages', async () => {
    respond(Object.assign(new Error('failed'), { code: 2, stderr: ' boom \n' }));

    await expect(pnpmLicensesList({ filters: ['{packages/a b}'] })).rejects.toThrow(
      'pnpm ls --json --depth=-1 "--filter={packages/a b}" failed (exit code 2): boom',
    );
  });
});
