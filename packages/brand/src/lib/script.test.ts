import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runAsScript } from './script.ts';

describe('runAsScript', () => {
  it('imports the module with its path as the script and restores the arguments', async () => {
    const argv = process.argv;
    const reset = vi.fn();
    const url = new URL('script.ts', import.meta.url);
    await runAsScript(url, reset);
    expect(reset).toHaveBeenCalledOnce();
    expect(process.argv).toBe(argv);
    expect(fileURLToPath(url)).toBe(import.meta.filename.replace('script.test.ts', 'script.ts'));
  });

  it('restores the arguments when the module fails', async () => {
    const argv = process.argv;
    await expect(runAsScript(new URL('missing.ts', import.meta.url), vi.fn())).rejects.toThrow();
    expect(process.argv).toBe(argv);
  });
});
