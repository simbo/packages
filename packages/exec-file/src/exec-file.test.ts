import { constants } from 'node:buffer';
import { execFile as nodeExecFile } from 'node:child_process';
import { mkdir, mkdtemp, open, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cwd, execPath } from 'node:process';
import { PassThrough, Readable } from 'node:stream';
import { setTimeout } from 'node:timers';
import { promisify } from 'node:util';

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
 * Creates a stream that emits some data and then fails.
 *
 * @param error - The error of the stream.
 * @returns The stream.
 */
function failingStream(error: Error): Readable {
  const stream: Readable = new Readable({
    read: () => {
      stream.push('partial');
      stream.destroy(error);
    },
  });
  return stream;
}

/**
 * Creates a stream that never emits data nor ends.
 *
 * @returns The stream.
 */
function pendingStream(): Readable {
  return new PassThrough();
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

  describe('input', () => {
    /**
     * Echoes standard input to standard output.
     */
    const echo = 'process.stdin.pipe(process.stdout)';

    it('writes text as UTF-8 and bytes unchanged to standard input', async () => {
      await expect(execFile(execPath, ['-e', echo], { input: 'grüße\n' })).resolves.toMatchObject({
        stdout: 'grüße\n',
      });
      await expect(
        execFileBuffer(execPath, ['-e', echo], { input: new Uint8Array([0x00, 0xff, 0x0a]) }),
      ).resolves.toMatchObject({ stdout: Buffer.from([0x00, 0xff, 0x0a]) });
    });

    it('pipes a stream to standard input and closes it at the end', async () => {
      const { stdout } = await execFile('cat', [], { input: Readable.from(['a', 'b', 'c']) });

      expect(stdout).toBe('abc');
    });

    it('pipes a large input that exceeds the pipe buffer', async () => {
      const input = Buffer.alloc(8 * 1024 * 1024, 'x');

      await expect(execFileBuffer('cat', [], { input })).resolves.toMatchObject({ stdout: input });
      await expect(execFileBuffer('cat', [], { input: Readable.from([input, input]) })).resolves.toMatchObject({
        stdout: Buffer.concat([input, input]),
      });
    });

    it('reads a file from an open file handle with tar', async () => {
      await mkdir(join(dir, 'package'));
      await writeFile(join(dir, 'package', 'package.json'), '{"name":"example"}');
      await promisify(nodeExecFile)('tar', ['-cf', 'package.tar', 'package/package.json'], { cwd: dir });
      const handle = await open(join(dir, 'package.tar'), 'r');

      try {
        const { stdout } = await execFile('tar', ['-xOf', '-', 'package/package.json'], {
          input: handle.createReadStream({ start: 0, autoClose: false }),
        });

        expect(stdout).toBe('{"name":"example"}');
        // The handle stays open.
        await expect(handle.stat()).resolves.toBeDefined();
      } finally {
        await handle.close();
      }
    });

    it('leaves a stream that the command does not read to the caller', async () => {
      const file = join(dir, 'input');
      await writeFile(file, Buffer.alloc(1024 * 1024, 'x'));
      const handle = await open(file, 'r');

      const input = handle.createReadStream({ autoClose: false });
      try {
        await expect(execFile(execPath, ['-e', ''], { input })).resolves.toMatchObject({ stdout: '' });
        expect(input.destroyed).toBe(false);
        expect(input.listenerCount('error')).toBe(0);
        await expect(handle.stat()).resolves.toMatchObject({ size: 1024 * 1024 });
      } finally {
        await handle.close();
      }
      // Closing the handle destroys the detached stream without an error.
      expect(input.destroyed).toBe(true);
      expect(input.errored).toBeNull();
    });

    it('reports the exit code of a command that exits without reading a large input', async () => {
      const input = Buffer.alloc(8 * 1024 * 1024, 'x');

      await expect(execFile(execPath, ['-e', ''], { input })).resolves.toMatchObject({ stdout: '' });
      await expect(failure('process.exitCode = 3', { input })).resolves.toMatchObject({ exitCode: 3 });
      await expect(
        failure('process.exitCode = 3', { input: Readable.from([input, input, input]) }),
      ).resolves.toMatchObject({ exitCode: 3 });
    });

    it('fails with the stream error as cause and terminates the command if the stream fails', async () => {
      const streamError = new Error('read failed');
      const input = failingStream(streamError);

      const error = await failure('process.stdin.resume(); setTimeout(() => {}, 10_000)', { input });

      expect(error.cause).toBe(streamError);
      expect(error.exitCode).toBeUndefined();
      expect(error.message).toMatch(/ failed \(input failed: read failed\)$/);
    });

    // Standard input closes only in response to the stream error, so the failure is recorded before `cat` can end.
    it('fails if the stream fails although the command succeeds with the input it got', async () => {
      const streamError = new Error('read failed');
      const input = failingStream(streamError);

      const error = await failure(echo, { input });

      expect(error.cause).toBe(streamError);
      expect(error.message).toMatch(/ failed \(input failed: read failed\)/);
    });

    it('terminates a command on timeout while the input is still pending', async () => {
      const input = pendingStream();

      const error = await failure('process.stdin.resume(); setTimeout(() => {}, 10_000)', { input, timeout: 100 });

      expect(error.message).toMatch(/ failed \(timed out after 100 ms\)$/);
      expect(input.listenerCount('error')).toBe(0);
    });

    it('terminates a command when aborted while the input is still pending', async () => {
      const input = pendingStream();

      const error = await failure('process.stdin.resume(); setTimeout(() => {}, 10_000)', {
        input,
        signal: AbortSignal.timeout(100),
      });

      expect(error.message).toMatch(/ failed \(.*abort.*\)$/i);
      expect(input.listenerCount('error')).toBe(0);
    });

    it('rejects input that is no string, Uint8Array, or stream before running', async () => {
      const debug = vi.fn<(message: string) => void>();

      await expect(
        execFile(execPath, ['-e', ''], { input: new Uint16Array([1]) as unknown as Uint8Array, debug }),
      ).rejects.toBeInstanceOf(TypeError);
      expect(debug).not.toHaveBeenCalled();
    });

    it('fails without running for a stream that has already failed or ended', async () => {
      const debug = vi.fn<(message: string) => void>();
      const streamError = new Error('read failed');
      const failed = new PassThrough();
      failed.on('error', () => {});
      failed.destroy(streamError);
      const ended = Readable.from(['data']);
      await ended.toArray();

      await expect(execFile('cat', [], { input: failed, debug })).rejects.toMatchObject({ cause: streamError });
      await expect(execFile('cat', [], { input: ended, debug })).rejects.toThrow(
        / failed \(input failed: The input stream has already ended or been destroyed\.\)$/,
      );
      await expect(execFile('cat', [], { input: new PassThrough().destroy(), debug })).rejects.toBeInstanceOf(
        ExecFileError,
      );
      expect(debug).not.toHaveBeenCalled();
    });

    it('fails for a stream that closes before its end', async () => {
      const input = new PassThrough();
      input.write('partial');
      setTimeout(() => input.destroy(), 100);

      const error = await failure(echo, { input });

      expect(error.message).toMatch(/ failed \(input failed: Premature close\)/);
    });

    it('fails for a stream that emits an error without a value', async () => {
      const input = new PassThrough();
      setTimeout(() => input.emit('error'), 100);

      const error = await failure(echo, { input });

      expect(error.cause).toBeUndefined();
      expect(error.message).toMatch(/ failed \(input failed: undefined\)/);
    });

    it('fails for a stream with chunks that standard input cannot take', async () => {
      const error = await failure(echo, { input: Readable.from([{ not: 'a chunk' }]) });

      expect(error.cause).toMatchObject({ code: 'ERR_INVALID_ARG_TYPE' });
      expect(error.message).toMatch(/ failed \(input failed: /);
    });

    it('kills a command that ignores SIGTERM after the stream fails', async () => {
      const input = new PassThrough();
      // Fails once the command has installed its handler.
      setTimeout(() => input.destroy(new Error('read failed')), 500);

      const error = await failure('process.on("SIGTERM", () => {}); setTimeout(() => {}, 10_000)', { input });

      expect(error).toMatchObject({ exitCode: undefined, signal: 'SIGKILL' });
      expect(error.message).toMatch(/ failed \(input failed: read failed\)$/);
    });

    it('reports exit code 0 if the command exited before the stream failed', async () => {
      const input = new PassThrough();
      setTimeout(() => input.destroy(new Error('read failed')), 200);
      // A detached grandchild keeps the output open after the command exits.
      const script =
        'require("node:child_process").spawn("sleep", ["1"], { stdio: ["ignore", "inherit", "inherit"] }).unref()';

      const error = await failure(script, { input });

      expect(error).toMatchObject({ exitCode: 0, signal: undefined });
      expect(error.message).toMatch(/ failed \(input failed: read failed\)$/);
    });

    it('reports an executable that cannot be started with an input stream', async () => {
      const input = Readable.from(['data']);

      const rejection = await execFile(join(dir, 'missing'), [], { input }).catch((error: unknown) => error);

      expect(rejection).toBeInstanceOf(ExecFileError);
      expect((rejection as ExecFileError).message).toMatch(/ failed \(.*ENOENT.*\)$/);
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
