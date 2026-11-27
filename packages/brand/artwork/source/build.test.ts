import { join } from 'node:path';

import { runAsScript } from '../../lib/script.ts';

describe('build.ts as a script', () => {
  const write = vi.fn();
  const mkdir = vi.fn();

  beforeEach(() => {
    vi.doMock('node:fs/promises', async importOriginal => {
      const fs = await importOriginal<typeof import('node:fs/promises')>();
      return { ...fs, default: fs, writeFile: write, mkdir };
    });
  });

  afterEach(() => {
    vi.doUnmock('node:fs/promises');
    vi.resetModules();
    write.mockReset();
    mkdir.mockReset();
  });

  it('writes the artwork into its folder', async () => {
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    const { buildArtworkFiles, ARTWORK_DIRECTORY } = await import('./build.ts');
    const paths = Object.keys(await buildArtworkFiles()).map(path => join(ARTWORK_DIRECTORY, path));
    expect(write.mock.calls.map(([path]) => path as string)).toEqual(paths);
  });
});
