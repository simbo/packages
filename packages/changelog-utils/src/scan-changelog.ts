import type { ChangelogHeadingLevel } from './changelog-utils.types.js';
import type { ChangelogHeading, ChangelogLine, Groups } from './internal.types.js';

const FENCE_OPEN = /^ {0,3}(?<fence>`{3,}|~{3,})(?<info>.*)$/u;

const COMMENT_OPEN = /^ {0,3}<!--/u;

const HEADING = /^ {0,3}(?<marks>#{1,6})(?:[ \t]+(?<text>.*?))?[ \t]*$/u;

const CLOSING_MARKS = /(?:^|[ \t]+)#+$/u;

const TOKEN = String.raw`(?:\d+(?:\.\d+)*(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?|unreleased)`;

const PREFIX = '(?:version |release )?';

/**
 * A version heading: a version token at the start of the heading text, with an
 * optional prefix, optionally as link text or link, followed by the end or a
 * separator (whitespace, en dash, em dash, parenthesis or colon). A hyphen
 * is no separator, so that `1.2.3-rc.1!` does not match as `1.2.3`.
 */
const VERSION_HEADING = new RegExp(
  String.raw`^(?:\[${PREFIX}(?<linked>v?${TOKEN})\](?:\([^)]*\))?|${PREFIX}(?<plain>v?${TOKEN}))(?=$|[\s\u{2013}\u{2014}(:])`,
  'iu',
);

/**
 * Normalizes a requested or written version for comparison: without a leading
 * `v` before a digit, and `unreleased` in lowercase.
 *
 * @param version - The version.
 * @returns The comparable version.
 */
export function normalizeVersion(version: string): string {
  const value = version.replace(/^v(?=\d)/iu, '');
  return value.toLowerCase() === 'unreleased' ? 'unreleased' : value;
}

/**
 * Splits a changelog into lines and marks fenced code blocks, HTML comments
 * and headings.
 *
 * The text is normalized first: a byte order mark is removed and CRLF and CR
 * become LF. Fences follow CommonMark: up to three spaces of indentation, at
 * least three backticks or tildes, closed by a fence of the same character and
 * at least the same length; an unclosed fence runs to the end. HTML comments
 * follow CommonMark HTML blocks of type 2: up to three spaces of indentation
 * and `<!--`, closed by the first line that contains `-->`, which may be the
 * opening line; an unclosed comment runs to the end. Whichever opens first
 * wins, so `<!--` in a fence is code and a fence in a comment is comment.
 *
 * @param changelog - The changelog text.
 * @returns The lines.
 */
export function scanChangelog(changelog: string): ChangelogLine[] {
  const texts = changelog
    .replace(/^\u{FEFF}/u, '')
    .replaceAll(/\r\n?/gu, '\n')
    .split('\n');
  let closes: ((text: string) => boolean) | undefined;
  return texts.map(text => {
    if (closes !== undefined) {
      if (closes(text)) closes = undefined;
      return { text, verbatim: true };
    }
    closes = openFence(text);
    if (closes !== undefined) return { text, verbatim: true };
    if (COMMENT_OPEN.test(text)) {
      if (!closesComment(text)) closes = closesComment;
      return { text, verbatim: true };
    }
    const heading = parseHeading(text);
    return heading === undefined ? { text, verbatim: false } : { text, verbatim: false, heading };
  });
}

/**
 * Checks whether a line opens a fenced code block.
 *
 * @param text - The line.
 * @returns The check for the closing fence, or `undefined` if the line opens none.
 */
function openFence(text: string): ((text: string) => boolean) | undefined {
  const { fence, info = '' } = match(FENCE_OPEN, text);
  if (fence === undefined) return undefined;
  const character = fence.startsWith('`') ? '`' : '~';
  if (character === '`' && info.includes('`')) return undefined;
  const closing = new RegExp(String.raw`^ {0,3}${character}{${fence.length},}[ \t]*$`, 'u');
  return line => closing.test(line);
}

/**
 * Checks whether a line closes an HTML comment. As in CommonMark, only `-->`
 * closes it, not `--!>` as in HTML.
 *
 * @param text - The line.
 * @returns Whether the line contains `-->`.
 */
function closesComment(text: string): boolean {
  return text.includes('-->');
}

/**
 * Parses an ATX heading.
 *
 * @param text - The line.
 * @returns The heading, or `undefined` if the line is none.
 */
function parseHeading(text: string): ChangelogHeading | undefined {
  const { marks, text: content = '' } = match(HEADING, text);
  if (marks === undefined) return undefined;
  const headingText = content.replace(CLOSING_MARKS, '');
  const { linked, plain } = match(VERSION_HEADING, headingText);
  const written = linked ?? plain;
  return {
    level: marks.length as ChangelogHeadingLevel,
    text: headingText,
    ...(written !== undefined && { version: { written, value: normalizeVersion(written) } }),
  };
}

/**
 * Matches a regular expression and returns its named groups.
 *
 * @param pattern - The regular expression.
 * @param text - The text.
 * @returns The named groups; missing groups are `undefined`.
 */
function match(pattern: RegExp, text: string): Groups {
  return pattern.exec(text)?.groups ?? {};
}
