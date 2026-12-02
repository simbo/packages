import { execFile } from 'node:child_process';
import { cwd as processCwd } from 'node:process';
import { promisify } from 'node:util';

import { PnpmError } from './pnpm-error.js';
import type { LicensesReport, PnpmLicensesListOptions } from './pnpm-license-check.types.js';
import { parseLicensesReport } from './report-schema.js';

const execFileAsync = promisify(execFile);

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
  let stdout: string;
  let stderr: string;
  try {
    ({ stdout, stderr } = await execFileAsync('pnpm', args, { cwd, encoding: 'utf8', maxBuffer: MAX_BUFFER }));
  } catch (error) {
    throw toPnpmError(args, error);
  }
  try {
    return JSON.parse(stdout) as unknown;
  } catch (error) {
    const output = [stdout, stderr]
      .map(text => text.trim())
      .filter(text => text.length > 0)
      .join('\n');
    throw new PnpmError(`${formatCommand(args)} returned no valid JSON${output ? `:\n${truncate(output)}` : ''}`, {
      args,
      stderr: stderr.trim(),
      cause: error,
    });
  }
}

/**
 * Shortens a text for messages.
 *
 * @param text - The text.
 * @returns The text, cut after `MAX_OUTPUT_LENGTH` characters.
 */
function truncate(text: string): string {
  return text.length > MAX_OUTPUT_LENGTH ? `${text.slice(0, MAX_OUTPUT_LENGTH)}…` : text;
}

/**
 * Formats a pnpm command for messages.
 *
 * @param args - The pnpm arguments.
 * @returns The command line.
 */
function formatCommand(args: readonly string[]): string {
  return ['pnpm', ...args].map(arg => (/^[\w%+,./:=@^~*!-]+$/.test(arg) ? arg : JSON.stringify(arg))).join(' ');
}

/**
 * Converts an error of `execFile` into a `PnpmError`.
 *
 * @param args - The pnpm arguments.
 * @param error - The error of `execFile`.
 * @returns The pnpm error.
 */
function toPnpmError(args: readonly string[], error: unknown): PnpmError {
  const { code, signal, stderr } = (error ?? {}) as { code?: unknown; signal?: unknown; stderr?: unknown };

  const exitCode = typeof code === 'number' ? code : undefined;
  const stderrText = (typeof stderr === 'string' ? stderr : '').trim();

  let reason: string;
  if (exitCode !== undefined) {
    reason = `exit code ${exitCode}`;
  } else if (typeof code !== 'string' && typeof signal === 'string') {
    reason = `terminated by ${signal}`;
  } else {
    reason = error instanceof Error ? error.message : String(error);
  }

  return new PnpmError(`${formatCommand(args)} failed (${reason})${stderrText ? `: ${stderrText}` : ''}`, {
    args,
    exitCode,
    stderr: stderrText,
    cause: error,
  });
}
