/**
 * Escapes the characters with a special meaning in regular expressions, so the
 * text matches literally.
 *
 * `RegExp.escape` does the same, but is not widely available in browsers yet.
 *
 * @param text - The text to escape.
 * @returns The escaped text.
 */
export function escapeRegExp(text: string): string {
  return text.replaceAll(/[\\^$.*+?()[\]{}|/-]/g, String.raw`\$&`);
}
