import { describe, expect, it } from 'vitest';

import { Sha256SumsFormatError } from './sha256-sums-format-error.js';
import { formatSha256Sums, isPlainFileName, parseSha256Sums, upsertSha256Sums } from './sha256-sums.js';

const A = 'a'.repeat(64);
const B = '0123456789abcdef'.repeat(4);
const C = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const BACKSLASH = '\\';

/**
 * Returns the error that a function throws.
 *
 * @param fn - The function.
 * @returns The thrown error.
 */
function catchError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the function to throw.');
}

describe('parseSha256Sums', () => {
  it('reads text-mode and binary-mode lines in file order', () => {
    const content = `${B}  tool-linux-x64.tar.gz\n${A} *tool-darwin-arm64.zip\n`;

    expect(parseSha256Sums(content)).toStrictEqual([
      { file: 'tool-linux-x64.tar.gz', digest: B },
      { file: 'tool-darwin-arm64.zip', digest: A },
    ]);
  });

  it('normalizes uppercase digests to lowercase', () => {
    expect(parseSha256Sums(`${C.toUpperCase()}  empty.txt\n`)).toStrictEqual([{ file: 'empty.txt', digest: C }]);
  });

  it('reads content without a trailing newline', () => {
    expect(parseSha256Sums(`${A}  a.txt\n${B}  b.txt`)).toStrictEqual([
      { file: 'a.txt', digest: A },
      { file: 'b.txt', digest: B },
    ]);
  });

  it('reads CRLF line endings and a byte order mark', () => {
    expect(parseSha256Sums(`\u{FEFF}${A}  a.txt\r\n${B} *b.txt\r\n`)).toStrictEqual([
      { file: 'a.txt', digest: A },
      { file: 'b.txt', digest: B },
    ]);
  });

  it('ignores empty lines', () => {
    expect(parseSha256Sums(`\n${A}  a.txt\n\n\r\n${B}  b.txt\n\n`)).toStrictEqual([
      { file: 'a.txt', digest: A },
      { file: 'b.txt', digest: B },
    ]);
  });

  it('returns no entries for empty content', () => {
    expect(parseSha256Sums('')).toStrictEqual([]);
    expect(parseSha256Sums('\n')).toStrictEqual([]);
  });

  it('keeps spaces and paths in file names', () => {
    expect(parseSha256Sums(`${A}   leading space.txt \n${B} *dist/app *.zip\n`)).toStrictEqual([
      { file: ' leading space.txt ', digest: A },
      { file: 'dist/app *.zip', digest: B },
    ]);
  });

  it.each([
    ['a digest that is too short', `${A.slice(1)}  a.txt`],
    ['a digest that is too long', `${A}0  a.txt`],
    ['a digest with a non-hex character', `${A.slice(1)}g  a.txt`],
    ['a single space before the name', `${A} a.txt`],
    ['a missing file name', `${A}  `],
    ['a tab as separator', `${A}\t a.txt`],
    ['leading whitespace', ` ${A}  a.txt`],
    ['an escaped name', `${BACKSLASH}${A}  a${BACKSLASH}nb.txt`],
    ['a line of only spaces', ' '.repeat(3)],
    ['the BSD format', `SHA256 (a.txt) = ${A}`],
  ])('rejects %s and names the line', (_, line) => {
    const error = catchError(() => parseSha256Sums(`${B}  ok.txt\n\n${line}\n`));

    expect(error).toBeInstanceOf(Sha256SumsFormatError);
    expect(error).toMatchObject({
      name: 'Sha256SumsFormatError',
      line: 3,
      message: 'Invalid line 3: expected "<SHA-256>  <file>" or "<SHA-256> *<file>".',
    });
  });

  it.each([
    ['a backslash', String.raw`${A}  dir\a.txt`],
    ['a carriage return', `${A}  a\rb.txt`],
  ])('rejects a file name with %s', (_, line) => {
    expect(() => parseSha256Sums(`${line}\n`)).toThrow(
      new Sha256SumsFormatError(
        'Invalid line 1: file names with a backslash or a carriage return are not supported.',
        1,
      ),
    );
  });

  it('rejects a file name that is listed twice, also in another mode', () => {
    const error = catchError(() => parseSha256Sums(`${A}  a.txt\n${B}  b.txt\n${C} *a.txt\n`));

    expect(error).toBeInstanceOf(Sha256SumsFormatError);
    expect(error).toMatchObject({
      line: 3,
      message: 'Invalid line 3: the file "a.txt" is listed already in line 1.',
    });
  });

  it.each([
    ['a path', 'dir/a.txt'],
    ['a parent directory', '../a.txt'],
    ['an absolute path', '/etc/passwd'],
    ['a dot', '.'],
  ])('rejects %s with the option plainFileNames', (_, file) => {
    const content = `${B}  ok.txt\n${A}  ${file}\n`;

    expect(parseSha256Sums(content)).toHaveLength(2);
    expect(() => parseSha256Sums(content, { plainFileNames: true })).toThrow(
      new Sha256SumsFormatError(
        `Invalid line 2: expected a file name without directory, got ${JSON.stringify(file)}.`,
        2,
      ),
    );
  });

  it('accepts plain file names with the option plainFileNames', () => {
    expect(parseSha256Sums(`${A}  a b.txt\n${B} *.hidden\n`, { plainFileNames: true })).toStrictEqual([
      { file: 'a b.txt', digest: A },
      { file: '.hidden', digest: B },
    ]);
  });

  it('counts empty lines in line numbers', () => {
    expect(catchError(() => parseSha256Sums(`\r\n\r\n${A}  a.txt\r\nnot a checksum\r\n`))).toMatchObject({
      line: 4,
    });
  });
});

describe('isPlainFileName', () => {
  it.each(['app.zip', 'a b.txt', '.hidden', '..x', 'x..', '...'])('accepts %j', name => {
    expect(isPlainFileName(name)).toBe(true);
  });

  it.each(['', '.', '..', 'dir/app.zip', '../app.zip', '/etc/passwd', String.raw`dir\app.zip`, String.raw`C:\app.zip`])(
    'rejects %j',
    name => {
      expect(isPlainFileName(name)).toBe(false);
    },
  );
});

describe('formatSha256Sums', () => {
  it('writes sorted text-mode lines with lowercase digests and a trailing newline', () => {
    expect(
      formatSha256Sums([
        { file: 'tool-linux-x64.tar.gz', digest: B.toUpperCase() },
        { file: 'tool-darwin-arm64.zip', digest: A },
      ]),
    ).toBe(`${A}  tool-darwin-arm64.zip\n${B}  tool-linux-x64.tar.gz\n`);
  });

  it('gives the same text for the same entries in any order', () => {
    const entries = [
      { file: 'b.txt', digest: B },
      { file: 'a.txt', digest: A },
      { file: 'c.txt', digest: C },
    ];

    expect(formatSha256Sums(entries)).toBe(formatSha256Sums(entries.toReversed()));
  });

  it('sorts by UTF-8 bytes, like LC_ALL=C sort', () => {
    const files = ['b', 'a', 'B', '_', 'ä', 'a b', 'a.txt', '\u{FF61}', '\u{1F600}'];
    const text = formatSha256Sums(files.map(file => ({ file, digest: A })));

    expect(parseSha256Sums(text).map(({ file }) => file)).toStrictEqual([
      'B',
      '_',
      'a',
      'a b',
      'a.txt',
      'b',
      'ä',
      '\u{FF61}',
      '\u{1F600}',
    ]);
  });

  it('does not change the given entries', () => {
    const entries = [
      { file: 'b.txt', digest: B.toUpperCase() },
      { file: 'a.txt', digest: A },
    ];
    const copy = entries.map(entry => ({ ...entry }));
    formatSha256Sums(entries);

    expect(entries).toStrictEqual(copy);
  });

  it('writes an empty string for no entries', () => {
    expect(formatSha256Sums([])).toBe('');
  });

  it('writes what parseSha256Sums reads', () => {
    const entries = [
      { file: 'a file.txt', digest: A },
      { file: 'dist/b.zip', digest: B },
    ];

    expect(parseSha256Sums(formatSha256Sums(entries))).toStrictEqual(entries);
  });

  it.each([
    ['too short', A.slice(1)],
    ['not hexadecimal', `${A.slice(1)}g`],
    ['empty', ''],
  ])('rejects a digest that is %s', (_, digest) => {
    expect(() => formatSha256Sums([{ file: 'a.txt', digest }])).toThrow(
      new TypeError('Invalid digest for "a.txt": expected 64 hexadecimal characters.'),
    );
  });

  it.each([
    ['empty', '', '""'],
    ['with a line feed', 'a\nb', String.raw`"a\nb"`],
    ['with a carriage return', 'a\rb', String.raw`"a\rb"`],
    ['with a backslash', String.raw`dir\a`, String.raw`"dir\\a"`],
    ['with a lone surrogate', 'a\u{D800}', String.raw`"a\ud800"`],
  ])('rejects a file name that is %s', (_, file, quoted) => {
    expect(() => formatSha256Sums([{ file, digest: A }])).toThrow(
      new TypeError(
        `Invalid file name ${quoted}: expected a non-empty name without line breaks, backslashes or lone surrogates.`,
      ),
    );
  });

  it('checks the file name before the digest', () => {
    expect(() => formatSha256Sums([{ file: 'a\nb', digest: 'abc' }])).toThrow(/^Invalid file name "a\\nb"/u);
  });

  it('quotes file names in messages', () => {
    expect(() => formatSha256Sums([{ file: 'say "hi"', digest: 'abc' }])).toThrow(
      new TypeError(String.raw`Invalid digest for "say \"hi\"": expected 64 hexadecimal characters.`),
    );
  });

  it('rejects a file name that is listed twice', () => {
    expect(() =>
      formatSha256Sums([
        { file: 'a.txt', digest: A },
        { file: 'a.txt', digest: B },
      ]),
    ).toThrow(new TypeError('The file "a.txt" is listed twice.'));
  });
});

describe('upsertSha256Sums', () => {
  it('creates the content for a new file', () => {
    expect(upsertSha256Sums('', { file: 'app.zip', digest: A })).toBe(`${A}  app.zip\n`);
  });

  it('adds an entry in sorted order', () => {
    const content = `${A}  a.tar.gz\n${C}  c.tar.gz\n`;

    expect(upsertSha256Sums(content, { file: 'b.tar.gz', digest: B })).toBe(
      `${A}  a.tar.gz\n${B}  b.tar.gz\n${C}  c.tar.gz\n`,
    );
  });

  it('replaces the entry of the same file name', () => {
    const content = `${A}  a.tar.gz\n${C}  b.tar.gz\n`;

    expect(upsertSha256Sums(content, { file: 'b.tar.gz', digest: B.toUpperCase() })).toBe(
      `${A}  a.tar.gz\n${B}  b.tar.gz\n`,
    );
  });

  it('gives the same text when run again', () => {
    const once = upsertSha256Sums(`${A}  a.tar.gz\n`, { file: 'b.tar.gz', digest: B });

    expect(upsertSha256Sums(once, { file: 'b.tar.gz', digest: B })).toBe(once);
  });

  it('normalizes the other lines to sorted text mode', () => {
    const content = `${C.toUpperCase()} *c.zip\r\n${A}  a.zip\r\n`;

    expect(upsertSha256Sums(content, { file: 'b.zip', digest: B })).toBe(`${A}  a.zip\n${B}  b.zip\n${C}  c.zip\n`);
  });

  it('rejects malformed content', () => {
    expect(() => upsertSha256Sums('not a checksum\n', { file: 'a.zip', digest: A })).toThrow(Sha256SumsFormatError);
  });

  it('rejects an invalid entry', () => {
    expect(() => upsertSha256Sums('', { file: 'a.zip', digest: 'abc' })).toThrow(TypeError);
  });
});
