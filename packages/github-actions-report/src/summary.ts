import type { HeaderCell, ReportStatus } from './github-actions-report.types.js';
import { escapeHtml } from './html.js';

/**
 * The icons in front of a status line, by status.
 */
export const STATUS_ICONS: Readonly<Record<ReportStatus, string>> = {
  success: '✅',
  info: 'ℹ️',
  warning: '⚠️',
  failure: '❌',
};

/**
 * Builds the header row of a table for `summary.addTable()` of
 * `@actions/core`.
 *
 * @param labels - The column labels as plain text; they are escaped.
 * @returns The header row.
 */
export function headerRow(...labels: string[]): HeaderCell[] {
  return labels.map(label => ({ data: escapeHtml(label), header: true }));
}

/**
 * Builds a status line for the job summary: the icon of the status, followed
 * by the content.
 *
 * @param status - The status: `success` (✅), `info` (ℹ️), `warning` (⚠️), or
 * `failure` (❌).
 * @param html - The content as HTML; it is not escaped, so escape any plain
 * text in it, for example with `escapeHtml()` or `code()`.
 * @returns The status line, such as `✅ No problems found.`.
 */
export function statusLine(status: ReportStatus, html: string): string {
  return `${STATUS_ICONS[status]} ${html}`;
}
