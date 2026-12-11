import escape from 'escape-html';

/**
 * Escapes the characters `"`, `&`, `'`, `<`, and `>` of a text for use in
 * HTML, such as the job summary.
 *
 * @param text - The plain text.
 * @returns The escaped text.
 */
export function escapeHtml(text: string): string {
  return escape(text);
}

/**
 * Formats a text as inline code for HTML, such as a package name or a commit
 * in the job summary.
 *
 * @param text - The plain text; it is escaped.
 * @returns The text, escaped and wrapped in `<code>`.
 */
export function code(text: string): string {
  return `<code>${escapeHtml(text)}</code>`;
}
