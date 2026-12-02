import { constants } from 'node:buffer';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cwd, execPath } from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { execFile, execFileBuffer, ExecFileError, formatCommand } from './index.js';

/**
 * Runs a Node.js script as a real child process and returns the rejection.
 *
 * @param script - The script to evaluate.
 * @param options - Options for `execFile()`.
 * @returns The rejection reason.
 */
async function failure(script: string, options: Parameters<typeof execFile>[2] = {}): Promise<ExecFileError<string>> {
  const rejection = await execFile(execPath, ['-e', script], options).catch((error: unknown) => error);
  expect(rejection).toBeInstanceOf(ExecFileError);
  return rejection as ExecFileError<string>;
}

/**
 * Tests running real child processes with the current Node.js executable.
 */
describe('exec-file', () => {
  let dir: string;

  beforeEach(async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'exec-file-'));
    dir = await realpath(tempDir);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  describe('execFile()', () => {
    it('returns the unchanged output as text and the command', async () => {
      const result = await execFile(execPath, [
        '-e',
        'process.stdout.write(" out\\n"); process.stderr.write("err\\n")',
      ]);

      expect(result).toEqual({
        command: formatCommand(execPath, ['-e', 'process.stdout.write(" out\\n"); process.stderr.write("err\\n")']),
        stdout: ' out\n',
        stderr: 'err\n',
      });
    });

    it('runs in the current working directory by default and in cwd if given', async () => {
      await expect(execFile(execPath, ['-p', 'process.cwd()'])).resolves.toMatchObject({ stdout: `${cwd()}\n` });
      await expect(execFile(execPath, ['-p', 'process.cwd()'], { cwd: dir })).resolves.toMatchObject({
        stdout: `${dir}\n`,
      });
    });

    it('passes arguments without a shell', async () => {
      const args = ['$HOME', '`id`', '; echo injected', '*', "'quoted'"];

      const { stdout } = await execFile(execPath, ['-p', 'JSON.stringify(process.argv.slice(1))', ...args]);

      expect(JSON.parse(stdout)).toEqual(args);
    });

    it('merges env over the process environment and removes undefined variables', async () => {
      vi.stubEnv('EXEC_FILE_A', 'from-process');
      vi.stubEnv('EXEC_FILE_B', 'from-process');
      const script = 'process.stdout.write(`${process.env.EXEC_FILE_A}|${process.env.EXEC_FILE_B}`)';

      await expect(execFile(execPath, ['-e', script])).resolves.toMatchObject({ stdout: 'from-process|from-process' });
      await expect(
        execFile(execPath, ['-e', script], { env: { EXEC_FILE_A: 'from-option', EXEC_FILE_B: undefined } }),
      ).resolves.toMatchObject({ stdout: 'from-option|undefined' });
    });

    it('passes the command and working directory to debug before running', async () => {
      const debug = vi.fn<(message: string) => void>();

      await execFile(execPath, ['-e', ''], { cwd: dir, debug });

      expect(debug).toHaveBeenCalledTimes(1);
      expect(debug).toHaveBeenCalledWith(`Running ${formatCommand(execPath, ['-e', ''])} in ${dir}`);
    });

    it('closes standard input, so a command that reads it does not wait', async () => {
      const script = 'process.stdin.resume(); process.stdin.on("end", () => process.stdout.write("end of input"))';

      await expect(execFile(execPath, ['-e', script])).resolves.toMatchObject({ stdout: 'end of input' });
    });

    it('rejects a maxBuffer above the maximum string length before running', async () => {
      const debug = vi.fn<(message: string) => void>();

      await expect(
        execFile(execPath, ['-e', ''], { maxBuffer: constants.MAX_STRING_LENGTH + 1, debug }),
      ).rejects.toBeInstanceOf(RangeError);
      expect(debug).not.toHaveBeenCalled();
    });
  });

  describe('execFileBuffer()', () => {
    it('returns binary output unchanged', async () => {
      const { stdout, stderr } = await execFileBuffer(execPath, [
        '-e',
        'process.stdout.write(Buffer.from([0x00, 0xff, 0x0a, 0x20, 0x0a]))',
      ]);

      expect(stdout).toEqual(Buffer.from([0x00, 0xff, 0x0a, 0x20, 0x0a]));
      expect(stderr).toEqual(Buffer.alloc(0));
    });

    it('accepts a maxBuffer above the maximum string length', async () => {
      await expect(
        execFileBuffer(execPath, ['-e', 'process.stdout.write("ok")'], { maxBuffer: constants.MAX_STRING_LENGTH + 1 }),
      ).resolves.toMatchObject({ stdout: Buffer.from('ok') });
    });

    it('keeps the output as buffers and the standard output out of the message on failure', async () => {
      const rejection = await execFileBuffer(execPath, [
        '-e',
        'process.stdout.write("secret-output"); process.stderr.write("boom"); process.exitCode = 2',
      ]).catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ExecFileError);
      expect(rejection).toMatchObject({ stdout: Buffer.from('secret-output'), stderr: Buffer.from('boom') });
      expect((rejection as ExecFileError).message).toMatch(/ failed \(exit code 2\)\nboom$/);
    });
  });

  describe('ExecFileError', () => {
    it('holds the exit code and the output of a failed command', async () => {
      const script = 'process.stdout.write("partial"); process.stderr.write("boom\\n"); process.exitCode = 3';

      const error = await failure(script);

      expect(error).toMatchObject({
        name: 'ExecFileError',
        file: execPath,
        args: ['-e', script],
        command: formatCommand(execPath, ['-e', script]),
        exitCode: 3,
        signal: undefined,
        stdout: 'partial',
        stderr: 'boom\n',
      });
      expect(error.message).toBe(`${formatCommand(execPath, ['-e', script])} failed (exit code 3)\nboom\npartial`);
      expect(error.cause).toBeInstanceOf(Error);
    });

    it('shortens long output in the message', async () => {
      const error = await failure('process.stderr.write("e".repeat(1000)); process.exitCode = 1');

      const [, output] = error.message.split('\n', 2);
      expect(output).toBe(`${'e'.repeat(500)}…`);
      expect(error.stderr).toBe('e'.repeat(1000));
    });

    it('holds the signal of a terminated command', async () => {
      const error = await failure('process.kill(process.pid, "SIGKILL")');

      expect(error).toMatchObject({ exitCode: undefined, signal: 'SIGKILL' });
      expect(error.message).toMatch(/ failed \(terminated by SIGKILL\)$/);
    });

    it('reports a command that exceeds the timeout', async () => {
      const error = await failure('setTimeout(() => {}, 10_000)', { timeout: 100 });

      expect(error).toMatchObject({ exitCode: undefined, signal: 'SIGTERM' });
      expect(error.message).toMatch(/ failed \(timed out after 100 ms\)$/);
    });

    it('reports a timeout even if the command exits with a code on SIGTERM', async () => {
      const error = await failure(
        'process.on("SIGTERM", () => { process.exitCode = 1; process.exit(); }); setTimeout(() => {}, 10_000)',
        { timeout: 1000 },
      );

      expect(error).toMatchObject({ exitCode: undefined, signal: undefined });
      expect(error.message).toMatch(/ failed \(timed out after 1000 ms\)$/);
    });

    it('reports a command that is aborted', async () => {
      const error = await failure('setTimeout(() => {}, 10_000)', { signal: AbortSignal.timeout(100) });

      expect(error.exitCode).toBeUndefined();
      expect(error.message).toMatch(/ failed \(.*abort.*\)$/i);
    });

    it('reports a command that exceeds maxBuffer', async () => {
      const error = await failure('process.stdout.write("x".repeat(4096))', { maxBuffer: 1024 });

      expect(error.exitCode).toBeUndefined();
      expect(error.message).toMatch(/ failed \(.*maxBuffer.*\)/);
    });

    it('reports an executable that cannot be started', async () => {
      const rejection = await execFile(join(dir, 'missing'), []).catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ExecFileError);
      expect(rejection).toMatchObject({ exitCode: undefined, signal: undefined, stdout: '', stderr: '' });
      expect((rejection as ExecFileError).message).toMatch(/ failed \(.*ENOENT.*\)$/);
    });

    it('reports a working directory that does not exist', async () => {
      const error = await failure('', { cwd: join(dir, 'missing') });

      expect(error.exitCode).toBeUndefined();
      expect(error.message).toMatch(/ failed \(.*ENOENT.*\)$/);
    });
  });

  describe('formatCommand()', () => {
    it('quotes parts with special characters', () => {
      expect(formatCommand('git', ['log', '--format=%H %s', '', 'a"b'])).toBe('git log "--format=%H %s" "" "a\\"b"');
    });

    it('formats a command without arguments', () => {
      expect(formatCommand('/usr/bin/git', [])).toBe('/usr/bin/git');
    });
  });
});
