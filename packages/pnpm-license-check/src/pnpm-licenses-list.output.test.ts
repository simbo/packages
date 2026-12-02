import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('execa', () => ({
  execa: vi.fn(),
}));

const { execa } = vi.mocked(await import('execa'));
const { pnpmLicensesList } = await import('./pnpm-licenses-list.js');

/**
 * Lets the mocked `execa` resolve with the output of a successful command.
 *
 * @param stdout - The standard output.
 * @param stderr - The standard error output.
 */
function respond(stdout: string, stderr = ''): void {
  execa.mockResolvedValue({
    escapedCommand: 'pnpm licenses list --json --prod',
    stdout,
    stderr,
  } as unknown as Awaited<ReturnType<typeof execa>>);
}

describe('pnpmLicensesList() with unexpected output', () => {
  beforeEach(() => {
    execa.mockReset();
  });

  it('fails with the output of pnpm if it is no JSON', async () => {
    respond('[WARN] something\n{}\n', ' more \n');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: 'pnpm licenses list --json --prod returned no valid JSON:\n[WARN] something\n{}\nmore',
      stderr: 'more',
    });
  });

  it('shortens long output in messages', async () => {
    respond('x'.repeat(600));

    await expect(pnpmLicensesList()).rejects.toThrow(`returned no valid JSON:\n${'x'.repeat(500)}…`);
  });

  it('fails without output', async () => {
    respond('');

    await expect(pnpmLicensesList()).rejects.toThrow(/returned no valid JSON$/);
  });

  it('fails if the output has an unexpected format', async () => {
    respond('{"MIT":[{"name":"a","version":"1.0.0","license":"MIT"}]}');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: expect.stringContaining('Unexpected format of the pnpm licenses report') as string,
    });
  });
});
