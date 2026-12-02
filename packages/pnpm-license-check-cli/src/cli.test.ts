import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./pnpm-license-check-cli.js', () => ({
  pnpmLicenseCheckCli: vi.fn(),
}));

vi.mock('@simbo/graceful-exit', () => ({
  gracefulExit: vi.fn(),
}));

const { gracefulExit } = vi.mocked(await import('@simbo/graceful-exit'));
const { pnpmLicenseCheckCli } = vi.mocked(await import('./pnpm-license-check-cli.js'));

describe('CLI', () => {
  beforeEach(() => {
    vi.resetModules();
    gracefulExit.mockClear();
  });

  it('exits with the code of the check', async () => {
    pnpmLicenseCheckCli.mockResolvedValue(1);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(undefined, 1);
  });

  it('exits with 2 on errors', async () => {
    const error = new Error('offline');
    pnpmLicenseCheckCli.mockRejectedValue(error);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(error, 2);
  });
});
