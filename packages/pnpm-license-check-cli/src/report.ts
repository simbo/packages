import { failure, success } from '@simbo/cli-output';
import type { LicenseCheckResult, StaleExceptionReason, ViolationReason } from '@simbo/pnpm-license-check';
import { bold, dim, yellow } from 'yoctocolors';

/**
 * The explanation of each violation reason.
 */
const VIOLATION_REASONS: Record<ViolationReason, string> = {
  unknown: 'no license found',
  invalid: 'not a valid SPDX expression',
  'not-allowed': 'not allowed',
};

/**
 * The explanation of each stale exception reason.
 */
const STALE_EXCEPTION_REASONS: Record<StaleExceptionReason, string> = {
  unmatched: 'matches no package',
  unnecessary: 'matches only packages with allowed licenses',
};

/**
 * Formats a count with its noun.
 *
 * @param count - The count.
 * @param noun - The noun for one; an `s` is added for any other count.
 * @returns The formatted count, such as `2 license violations`.
 */
function formatCount(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * Formats the result of a license check as report lines.
 *
 * @param result - The result.
 * @returns The report lines.
 */
export function formatReport(result: LicenseCheckResult): string[] {
  const { packages, violations, staleExceptions, summary, unknown } = result;
  const lines: string[] = [];

  if (violations.length > 0) {
    lines.push(failure(`${formatCount(violations.length, 'license violation')}:`));
    for (const { name, version, license, reason } of violations) {
      lines.push(`  ${bold(`${name}@${version}`)} ${yellow(license)} ${dim(`(${VIOLATION_REASONS[reason]})`)}`);
    }
  }

  if (staleExceptions.length > 0) {
    lines.push(failure(`${formatCount(staleExceptions.length, 'stale exception')}:`));
    for (const { exception, reason } of staleExceptions) {
      lines.push(
        `  ${bold(`${exception.name}@${exception.range}`)} ${dim(`(${STALE_EXCEPTION_REASONS[reason]}: ${exception.reason})`)}`,
      );
    }
  }

  if (unknown > 0) {
    lines.push(
      yellow(
        `pnpm found no license for ${formatCount(unknown, 'package version')}. Run "pnpm install" first if the installed modules are not current.`,
      ),
    );
  }

  if (lines.length > 0) return lines;

  const width = Math.max(0, ...Object.values(summary).map(count => String(count).length));
  for (const [license, count] of Object.entries(summary)) {
    lines.push(`  ${String(count).padStart(width)}  ${license}`);
  }
  const excepted = packages.filter(({ status }) => status === 'excepted').length;
  lines.push(
    success(
      `All ${formatCount(packages.length, 'package version')} have allowed licenses${excepted > 0 ? dim(` (${excepted} by exception)`) : ''}.`,
    ),
  );
  return lines;
}
