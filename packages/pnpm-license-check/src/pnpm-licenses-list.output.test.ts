import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@simbo/exec-file', () => ({
  execFile: vi.fn(),
}));

const { execFile } = vi.mocked(await import('@simbo/exec-file'));
const { pnpmLicensesList } = await import('./pnpm-licenses-list.js');

/**
 * Lets the mocked `execFile` resolve with the output of a successful command.
 *
 * @param stdout - The standard output.
 * @param stderr - The standard error output.
 */
function respond(stdout: string, stderr = ''): void {
  execFile.mockResolvedValue({ command: 'pnpm licenses list --json --prod', stdout, stderr });
}

describe('pnpmLicensesList() with unexpected output', () => {
  beforeEach(() => {
    execFile.mockReset();
  });

  it('fails with the parse error if the output is no JSON', async () => {
    respond('[WARN] something\n{}\n', ' more \n');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: expect.stringMatching(
        /^pnpm licenses list --json --prod returned no valid JSON: .*"\[WARN\] something/s,
      ) as string,
      stderr: 'more',
    });
  });

  it('fails without output', async () => {
    respond('');

    await expect(pnpmLicensesList()).rejects.toThrow(
      'pnpm licenses list --json --prod returned no valid JSON: Unexpected end of JSON input',
    );
  });

  it('fails if the output has an unexpected format', async () => {
    respond('{"MIT":[{"name":"a","version":"1.0.0","license":"MIT"}]}');

    await expect(pnpmLicensesList()).rejects.toMatchObject({
      name: 'PnpmError',
      message: expect.stringContaining('Unexpected format of the pnpm licenses report') as string,
    });
  });
});
