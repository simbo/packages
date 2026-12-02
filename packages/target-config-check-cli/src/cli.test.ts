import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./target-config-check-cli.js', () => ({
  targetConfigCheckCli: vi.fn(),
}));

vi.mock('@simbo/graceful-exit', () => ({
  gracefulExit: vi.fn(),
}));

const { gracefulExit } = vi.mocked(await import('@simbo/graceful-exit'));
const { targetConfigCheckCli } = vi.mocked(await import('./target-config-check-cli.js'));

describe('CLI', () => {
  beforeEach(() => {
    vi.resetModules();
    gracefulExit.mockClear();
  });

  it('exits with the code of the check', async () => {
    targetConfigCheckCli.mockResolvedValue(1);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(undefined, 1);
  });

  it('exits with 2 on errors', async () => {
    const error = new Error('broken');
    targetConfigCheckCli.mockRejectedValue(error);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(error, 2);
  });
});
