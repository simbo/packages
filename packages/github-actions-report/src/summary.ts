import type { CustomStatusIcon, HeaderCell, ReportStatus } from './github-actions-report.types.js';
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
 * Builds a status line for the job summary: the icon of the status or a custom
 * icon, followed by the content.
 *
 * @param status - The status: `success` (✅), `info` (ℹ️), `warning` (⚠️), or
 * `failure` (❌), or a custom icon such as `{ icon: '🧪' }`; a custom icon is
 * not escaped, and an empty one leaves out the icon and the space.
 * @param html - The content as HTML; it is not escaped, so escape any plain
 * text in it, for example with `escapeHtml()` or `code()`.
 * @returns The status line, such as `✅ No problems found.`.
 */
export function statusLine(status: ReportStatus | CustomStatusIcon, html: string): string {
  const icon = typeof status === 'string' ? STATUS_ICONS[status] : status.icon;
  return icon === '' ? html : `${icon} ${html}`;
}
