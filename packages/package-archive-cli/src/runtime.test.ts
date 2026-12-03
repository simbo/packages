import { stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';

import { describe, expect, it, vi } from 'vitest';

vi.mock('node:readline/promises', () => ({
  createInterface: vi.fn(),
}));

const { createInterface } = vi.mocked(await import('node:readline/promises'));
const { createRuntime } = await import('./runtime.js');

describe('createRuntime()', () => {
  const runtime = createRuntime();

  it('runs a command and returns its output', async () => {
    await expect(runtime.run('node', ['-e', 'process.stdout.write("out")'], tmpdir())).resolves.toBe('out');
  });

  it('rejects a failing command', async () => {
    await expect(runtime.run('node', ['-e', 'process.exit(3)'], tmpdir())).rejects.toThrow();
  });

  it('runs an interactive command', async () => {
    await expect(runtime.runInteractive('node', ['-e', ''], tmpdir())).resolves.toBeUndefined();
  });

  it('rejects an interactive command that fails', async () => {
    await expect(runtime.runInteractive('node', ['-e', 'process.exit(3)'], tmpdir())).rejects.toThrow(
      'node exited with code 3.',
    );
  });

  it('rejects an interactive command that does not exist', async () => {
    await expect(runtime.runInteractive('does-not-exist-package-archive', [], tmpdir())).rejects.toThrow('ENOENT');
  });

  it('creates a new directory', async () => {
    const directory = await runtime.createDirectory();

    expect((await stat(directory)).isDirectory()).toBe(true);
    expect(await runtime.createDirectory()).not.toBe(directory);
  });

  it.each([
    ['y', true],
    [' Yes ', true],
    ['YES', true],
    ['', false],
    ['n', false],
    ['yess', false],
  ])('answers %j with %s', async (answer, expected) => {
    const close = vi.fn();
    const question = vi.fn(async () => answer);
    createInterface.mockReturnValue({ question, close } as unknown as ReturnType<typeof createInterface>);

    await expect(runtime.confirm('Continue? ')).resolves.toBe(expected);
    expect(question).toHaveBeenCalledWith('Continue? ');
    expect(close).toHaveBeenCalled();
  });
});
