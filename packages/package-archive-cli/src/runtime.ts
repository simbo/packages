import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cwd, stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';

import { execFile } from '@simbo/exec-file';

import type { CliRuntime } from './package-archive-cli.types.js';

/**
 * Creates the runtime of the CLI on the real system.
 *
 * @returns The runtime.
 */
export function createRuntime(): CliRuntime {
  return {
    workingDir: cwd(),
    run: async (command, args, directory) => (await execFile(command, args, { cwd: directory })).stdout,
    runInteractive: async (command, args, directory) => {
      // once() rejects if the command emits 'error', for example if it is missing.
      const [code] = (await once(spawn(command, args, { cwd: directory, stdio: 'inherit' }), 'exit')) as [
        number | null,
      ];
      if (code !== 0) throw new Error(`${command} exited with code ${String(code)}.`);
    },
    confirm: async question => {
      const terminal = createInterface({ input: stdin, output: stdout });
      try {
        return /^y(?:es)?$/iu.test((await terminal.question(question)).trim());
      } finally {
        terminal.close();
      }
    },
    isInteractive: stdin.isTTY && stdout.isTTY,
    createDirectory: async () => mkdtemp(join(tmpdir(), 'package-archive-')),
  };
}
