import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./platform-check-cli.js', () => ({
  platformCheckCli: vi.fn(),
}));

vi.mock('@simbo/graceful-exit', () => ({
  gracefulExit: vi.fn(),
}));

const { gracefulExit } = vi.mocked(await import('@simbo/graceful-exit'));
const { platformCheckCli } = vi.mocked(await import('./platform-check-cli.js'));

describe('CLI', () => {
  beforeEach(() => {
    vi.resetModules();
    gracefulExit.mockClear();
  });

  it('exits with the code of the check', async () => {
    platformCheckCli.mockResolvedValue(1);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(undefined, 1);
  });

  it('exits with 2 on errors', async () => {
    const error = new Error('offline');
    platformCheckCli.mockRejectedValue(error);

    await import('./cli.js');

    expect(gracefulExit).toHaveBeenCalledWith(error, 2);
  });
});
