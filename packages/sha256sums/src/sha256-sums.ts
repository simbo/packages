import { Sha256SumsFormatError } from './sha256-sums-format-error.js';
import type { ParseSha256SumsOptions, Sha256SumsEntry } from './sha256sums.types.js';

/**
 * A line as `sha256sum` writes it: the digest, a space, the mode marker (a
 * space for text mode, `*` for binary mode) and the file name.
 */
const LINE = /^(?<digest>[\dA-Fa-f]{64}) (?<marker>[ *])(?<file>.+)$/su;

/**
 * A SHA-256 digest in hexadecimal, in any case.
 */
const DIGEST = /^[\dA-Fa-f]{64}$/u;

/**
 * Characters a file name must not contain: `sha256sum` escapes them, and this
 * package does not read or write escaped names.
 */
const UNSUPPORTED_NAME_CHARACTERS = /[\n\r\\]/u;

/**
 * The byte order mark that some Windows tools write at the start of a file.
 */
const BYTE_ORDER_MARK = '\u{FEFF}';

/**
 * Checks whether a file name is a plain file name without directory: not
 * empty, not `.` or `..`, and without `/` or `\`. Such a name stays inside the
 * directory it is joined with.
 *
 * @param name - The file name.
 * @returns Whether the name is a plain file name.
 */
export function isPlainFileName(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && !/[/\\]/u.test(name);
}

/**
 * Reads the content of a `SHA256SUMS` file, as `sha256sum` writes it.
 *
 * - Every non-empty line is `<digest>  <file>` (text mode) or
 *   `<digest> *<file>` (binary mode); the mode is not kept.
 * - The digest has 64 hexadecimal characters in any case and is returned in
 *   lowercase.
 * - The file name is everything after the marker, including spaces. It may be
 *   a path, unless the option `plainFileNames` is set.
 * - Lines end with `\n` or `\r\n`; a trailing newline and empty lines are
 *   ignored, and so is a byte order mark at the start.
 * - Escaped names (lines starting with `\`) and names with a backslash or a
 *   carriage return are not supported.
 *
 * @param content - The content of the file.
 * @param options - The options.
 * @returns The entries in the order of the file.
 * @throws {Sha256SumsFormatError} If a line is malformed, lists a file name
 * that an earlier line lists already, or lists a path although
 * `plainFileNames` is set; the error names the line.
 */
export function parseSha256Sums(content: string, options: ParseSha256SumsOptions = {}): Sha256SumsEntry[] {
  const text = content.startsWith(BYTE_ORDER_MARK) ? content.slice(BYTE_ORDER_MARK.length) : content;
  const entries: Sha256SumsEntry[] = [];
  const lineByFile = new Map<string, number>();
  for (const [index, rawLine] of text.split('\n').entries()) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    if (line === '') continue;
    const number = index + 1;
    const entry = parseLine(line, number, options);
    const first = lineByFile.get(entry.file);
    if (first !== undefined) {
      throw new Sha256SumsFormatError(
        `Invalid line ${number}: the file ${JSON.stringify(entry.file)} is listed already in line ${first}.`,
        number,
      );
    }
    lineByFile.set(entry.file, number);
    entries.push(entry);
  }
  return entries;
}

/**
 * Reads one non-empty line of a `SHA256SUMS` file.
 *
 * @param line - The line without line ending.
 * @param number - The number of the line, starting at 1.
 * @param options - The options of {@link parseSha256Sums}.
 * @returns The entry with the digest in lowercase.
 * @throws {Sha256SumsFormatError} If the line is malformed or its file name is
 * not supported or not allowed.
 */
function parseLine(line: string, number: number, options: ParseSha256SumsOptions): Sha256SumsEntry {
  const groups: Record<string, string | undefined> = { ...LINE.exec(line)?.groups };
  const { digest, file } = groups;
  if (digest === undefined || file === undefined) {
    throw new Sha256SumsFormatError(
      `Invalid line ${number}: expected "<SHA-256>  <file>" or "<SHA-256> *<file>".`,
      number,
    );
  }
  if (UNSUPPORTED_NAME_CHARACTERS.test(file)) {
    throw new Sha256SumsFormatError(
      `Invalid line ${number}: file names with a backslash or a carriage return are not supported.`,
      number,
    );
  }
  if (options.plainFileNames === true && !isPlainFileName(file)) {
    throw new Sha256SumsFormatError(
      `Invalid line ${number}: expected a file name without directory, got ${JSON.stringify(file)}.`,
      number,
    );
  }
  return { file, digest: digest.toLowerCase() };
}

/**
 * Writes entries in the text-mode format of `sha256sum`: one line
 * `<digest>  <file>` per entry, digests in lowercase, sorted by the UTF-8
 * bytes of the file names (as `LC_ALL=C sort`), every line ending with `\n`.
 * The same entries in any order give the same text.
 *
 * @param entries - The entries.
 * @returns The content of the file; an empty string for no entries.
 * @throws {TypeError} If a file name is empty, contains a line break, a
 * backslash or a lone surrogate, or is listed twice, or if a digest is not 64
 * hexadecimal characters.
 */
export function formatSha256Sums(entries: readonly Sha256SumsEntry[]): string {
  const files = new Set<string>();
  for (const { file, digest } of entries) {
    if (file === '' || UNSUPPORTED_NAME_CHARACTERS.test(file) || !file.isWellFormed()) {
      throw new TypeError(
        `Invalid file name ${JSON.stringify(file)}: expected a non-empty name without line breaks, backslashes or lone surrogates.`,
      );
    }
    if (!DIGEST.test(digest)) {
      throw new TypeError(`Invalid digest for ${JSON.stringify(file)}: expected 64 hexadecimal characters.`);
    }
    if (files.has(file)) {
      throw new TypeError(`The file ${JSON.stringify(file)} is listed twice.`);
    }
    files.add(file);
  }
  return entries
    .map(({ file, digest }) => ({ key: Buffer.from(file), line: `${digest.toLowerCase()}  ${file}\n` }))
    .toSorted((a, b) => Buffer.compare(a.key, b.key))
    .map(({ line }) => line)
    .join('');
}

/**
 * Adds the entry for one file to the content of a `SHA256SUMS` file, or
 * replaces the entry of the same file name. Running it again with the same
 * entry gives the same text.
 *
 * The whole content is parsed and written again by {@link formatSha256Sums}:
 * all lines in text mode, sorted by file name, digests in lowercase.
 *
 * @param content - The current content of the file; an empty string if the
 * file does not exist yet.
 * @param entry - The entry to add or replace.
 * @returns The new content of the file.
 * @throws {Sha256SumsFormatError} If `content` cannot be read, as
 * {@link parseSha256Sums} describes.
 * @throws {TypeError} If `entry` is invalid, as {@link formatSha256Sums}
 * describes.
 */
export function upsertSha256Sums(content: string, entry: Sha256SumsEntry): string {
  const entries = parseSha256Sums(content).filter(({ file }) => file !== entry.file);
  return formatSha256Sums([...entries, { file: entry.file, digest: entry.digest }]);
}
