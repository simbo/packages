# Exec File

📦 [**`@simbo/exec-file`**](https://npmjs.com/package/@simbo/exec-file)

Run executables without a shell and get their output as text or buffer, with
errors that hold the exit code, the signal, and the output.

A small layer over `execFile` from `node:child_process` for command line tools,
GitHub Actions, and libraries that run programs such as Git or pnpm.

## Features

- `execFile()` returns the standard output and standard error as text

- `execFileBuffer()` returns them as buffers, for binary data

- Failures reject with an `ExecFileError` that holds the command, the exit code,
  the signal, and the output, with a message that tells why the command failed

- Options for the working directory, environment variables merged over
  `process.env`, `maxBuffer`, a timeout, and an `AbortSignal`

- A `debug` callback receives each command before it runs, for example
  `core.debug` from `@actions/core`

- Zero dependencies

## Requirements

Requires Node.js `^24.15.0 || >=26.0.0`.

Windows batch files, such as the `.cmd` shims of npm packages, cannot run
without a shell, so they are not supported.

## Installation

Install `@simbo/exec-file` from the npm registry:

```bash
npm i @simbo/exec-file
```

## Usage

For a complete API reference, see the
[documentation](https://simbo.de/packages/modules/_simbo_exec-file/).

```ts
import { execFile, execFileBuffer, ExecFileError } from '@simbo/exec-file';

const { stdout } = await execFile('pnpm', ['licenses', 'list', '--json'], {
  cwd: '/path/to/repo',
});

const { stdout: blob } = await execFileBuffer('git', [
  'cat-file',
  'blob',
  'HEAD:image.png',
]);

try {
  await execFile('git', ['switch', 'missing-branch']);
} catch (error) {
  if (error instanceof ExecFileError) {
    console.error(error.exitCode, error.stderr);
  }
}
```

The output is returned unchanged; trim it where needed. Standard input is
closed, so a command that reads it gets the end of input instead of waiting.

### Options

| Option      | Description                                                          | Default         |
| ----------- | -------------------------------------------------------------------- | --------------- |
| `cwd`       | The working directory of the command.                                | `process.cwd()` |
| `env`       | Variables merged over `process.env`; `undefined` removes a variable. | none            |
| `maxBuffer` | The largest output in bytes on standard output or standard error.    | 256 MiB         |
| `timeout`   | Milliseconds after which the command is terminated with `SIGTERM`.   | none            |
| `signal`    | An `AbortSignal` that terminates the command.                        | none            |
| `debug`     | A callback for the command and the working directory before it runs. | none            |

For text, `maxBuffer` must not exceed the maximum string length of V8
(`buffer.constants.MAX_STRING_LENGTH`); `execFile()` rejects with a `RangeError`
otherwise. Use `execFileBuffer()` for larger output.

The option `signal` is an `AbortSignal`, while `ExecFileError.signal` is the
name of the signal that terminated a command, as in `node:child_process`.

### Errors

`execFile()` and `execFileBuffer()` reject with an `ExecFileError` if the
command cannot be started, exits with a non-zero code, is terminated, times out,
is aborted, or exceeds `maxBuffer`.

The message starts with the command and the reason, such as
`git status failed (exit code 128)`, followed by the trimmed standard error
output and, for `execFile()`, the standard output, shortened to 500 characters.
The properties hold the full details:

| Property   | Description                                                           |
| ---------- | --------------------------------------------------------------------- |
| `file`     | The executable.                                                       |
| `args`     | The arguments.                                                        |
| `command`  | The command line, for messages.                                       |
| `exitCode` | The exit code, or `undefined` if the command did not exit on its own. |
| `signal`   | The name of the signal that terminated the command, or `undefined`.   |
| `stdout`   | The standard output up to the failure.                                |
| `stderr`   | The standard error output up to the failure.                          |
| `cause`    | The original error of `node:child_process`.                           |

The output is text for `execFile()` and buffers for `execFileBuffer()`, typed as
`ExecFileError<string>` and `ExecFileError<Buffer>`. `exitCode` is `undefined`
for a timeout, even if the command exited with a code after `SIGTERM`.

Check `exitCode` to tell a command that reported a failure from one that could
not run to completion:

```ts
try {
  await execFile('git', ['fetch', 'origin']);
} catch (error) {
  if (error instanceof ExecFileError && error.exitCode === undefined) {
    throw error; // the command did not run to completion
  }
  // the command ran and reported a failure
}
```

`formatCommand()` formats a command line the same way as the messages, quoting
the parts that contain special characters.

## Security

The arguments are passed to the executable as given, without a shell, so no
shell interprets them. The executable itself, however, may run commands that
some of its options name, such as `--upload-pack` for `git clone`.
`@simbo/exec-file` does not filter arguments.

Never pass untrusted values, such as user input or data from a pull request, as
options. Place them where the executable cannot read them as options, for
example after `--end-of-options` or `--` for Git.

### Secrets and Logs

`@simbo/exec-file` does not redact or escape anything. The `debug` message, the
`command`, and the message of an `ExecFileError` contain all arguments; the
error message also contains the start of the output, and `stdout` and `stderr`
hold it in full.

- Do not pass secrets as arguments. Pass them through `env` or a file instead,
  for example a token for Git through `GIT_CONFIG_*` variables or a credential
  helper.
- In GitHub Actions, the runner masks registered secrets in all log output.
  Register every secret that an action reads or creates itself, such as an
  installation token, with `core.setSecret()` before it can reach a command.
- The output of a command may contain lines that look like workflow commands,
  such as `::stop-commands::`. Log messages and output only through functions
  that escape them, such as `core.setFailed()`, `core.error()`, or
  `core.warning()`, never raw through `console.log()` or `core.info()`.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
