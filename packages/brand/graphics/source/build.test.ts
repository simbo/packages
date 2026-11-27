import process from 'node:process';

import { runAsScript } from '../../lib/script.ts';

describe('build.ts as a script', () => {
  const writeFiles = vi.fn();
  let files: Record<string, string> = {};

  beforeEach(() => {
    files = { 'lockup.svg': '<svg/>' };
    vi.doMock('../../lib/exports.ts', async importOriginal => ({
      ...(await importOriginal<typeof import('../../lib/exports.ts')>()),
      writeFiles,
    }));
    // The graphics come from a stub; rasterizing the real ones takes seconds.
    vi.doMock('./graphics.ts', async importOriginal => ({
      ...(await importOriginal<typeof import('./graphics.ts')>()),
      renderGraphics: () => ({ ...files }),
    }));
  });

  afterEach(() => {
    vi.doUnmock('../../lib/exports.ts');
    vi.doUnmock('./graphics.ts');
    vi.resetModules();
    vi.restoreAllMocks();
    writeFiles.mockReset();
    process.exitCode = undefined;
  });

  it('writes the graphics and says how many', async () => {
    const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(writeFiles).toHaveBeenCalledOnce();
    expect(output).toHaveBeenCalledWith(expect.stringMatching(/^\d+ files in graphics\n$/));
  });

  it('refuses files larger than GitHub accepts', async () => {
    files = { 'large.svg': 'x'.repeat(1024 * 1024 + 1) };
    const error = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(error).toHaveBeenCalledWith('large.svg: larger than GitHub accepts\n');
    expect(writeFiles).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
