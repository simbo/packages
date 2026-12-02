import { cwd as processCwd } from 'node:process';

import { execa, type ExecaError } from 'execa';

import { PnpmError } from './pnpm-error.js';
import type { LicensesReport, PnpmLicensesListOptions } from './pnpm-license-check.types.js';
import { parseLicensesReport } from './report-schema.js';

/**
 * The `maxBuffer` for the output of pnpm: 256 MiB, enough for large monorepos.
 */
const MAX_BUFFER = 268_435_456;

/**
 * The maximum length of pnpm output in messages.
 */
const MAX_OUTPUT_LENGTH = 500;

/**
 * Lists the licenses of the dependencies with `pnpm licenses list --json`.
 *
 * Each filter must match at least one workspace, because pnpm silently lists
 * nothing for a filter without matches. For an exclusion such as
 * `!./packages/a`, the excluded selector must match. pnpm does not list workspace packages
 * (`workspace:*`) and reports `Unknown` for packages that are not installed.
 *
 * @param options - Where to run pnpm and what to list.
 * @returns The validated report.
 * @throws {PnpmError} If pnpm fails, a filter matches no workspace, or the output is unexpected.
 */
export async function pnpmLicensesList(options: PnpmLicensesListOptions = {}): Promise<LicensesReport> {
  const { cwd = processCwd(), filters = [], prod = true } = options;
  const filterArgs = filters.map(filter => `--filter=${filter}`);

  const matches = await Promise.all(filters.map(async filter => matchesWorkspace(filter, cwd)));
  const unmatched = filters.filter((_, index) => !matches[index]);
  if (unmatched.length > 0) {
    throw new PnpmError(`No workspace matches the filters: ${unmatched.join(', ')}`, { args: filterArgs });
  }

  const args = ['licenses', 'list', '--json', ...(prod ? ['--prod'] : []), ...filterArgs];
  const report = await pnpmJson(args, cwd);
  try {
    return parseLicensesReport(report);
  } catch (error) {
    throw new PnpmError((error as Error).message, { args, cause: error });
  }
}

/**
 * Whether a pnpm filter matches at least one workspace. An exclusion such as
 * `!./packages/a` matches if the excluded selector does.
 *
 * @param filter - The pnpm filter.
 * @param cwd - The directory to run pnpm in.
 * @returns `true` if a workspace matches.
 * @throws {PnpmError} If pnpm fails or the output is not JSON.
 */
async function matchesWorkspace(filter: string, cwd: string): Promise<boolean> {
  const selector = filter.startsWith('!') ? filter.slice(1) : filter;
  const workspaces = await pnpmJson(['ls', '--json', '--depth=-1', `--filter=${selector}`], cwd);
  return !Array.isArray(workspaces) || workspaces.length > 0;
}

/**
 * Runs a pnpm command and parses its standard output as JSON.
 *
 * @param args - The pnpm arguments.
 * @param cwd - The directory to run pnpm in.
 * @returns The parsed output.
 * @throws {PnpmError} If pnpm fails or the output is not JSON.
 */
async function pnpmJson(args: readonly string[], cwd: string): Promise<unknown> {
  let result;
  try {
    result = await execa('pnpm', args, { cwd, maxBuffer: MAX_BUFFER });
  } catch (error) {
    const failure = error as ExecaError;
    throw new PnpmError(withOutput(failure.shortMessage, failure.stdout, failure.stderr), {
      args,
      exitCode: failure.exitCode,
      stderr: typeof failure.stderr === 'string' ? failure.stderr.trim() : '',
      cause: error,
    });
  }
  const { escapedCommand, stdout, stderr } = result;
  try {
    return JSON.parse(stdout) as unknown;
  } catch (error) {
    throw new PnpmError(withOutput(`${escapedCommand} returned no valid JSON`, stdout, stderr), {
      args,
      stderr: stderr.trim(),
      cause: error,
    });
  }
}

/**
 * Appends the output of pnpm to a message, shortened.
 *
 * @param message - The message.
 * @param stdout - The standard output.
 * @param stderr - The standard error output.
 * @returns The message, followed by the output if there is any.
 */
function withOutput(message: string, stdout: unknown, stderr: unknown): string {
  const output = [stdout, stderr]
    .map(text => (typeof text === 'string' ? text.trim() : ''))
    .filter(text => text.length > 0)
    .join('\n');
  if (output.length === 0) return message;
  return `${message}:\n${output.length > MAX_OUTPUT_LENGTH ? `${output.slice(0, MAX_OUTPUT_LENGTH)}…` : output}`;
}
