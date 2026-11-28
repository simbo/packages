import process from 'node:process';
import { fileURLToPath } from 'node:url';

/**
 * Runs a module as a script, as `node <module>` would: its check of `process.argv[1]` passes.
 * The module is imported again, so mocks set with `vi.doMock` before apply to it.
 *
 * @param url - The URL of the module.
 * @param resetModules - Clears the module cache, such as `vi.resetModules`.
 */
export async function runAsScript(url: URL, resetModules: () => unknown): Promise<void> {
  const { argv } = process;
  process.argv = [argv[0] ?? 'node', fileURLToPath(url)];
  resetModules();
  try {
    await import(fileURLToPath(url));
  } finally {
    process.argv = argv;
  }
}
