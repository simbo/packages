import { readdir, readFile } from 'node:fs/promises';

/**
 * The root of the repository.
 */
const ROOT = new URL('../', import.meta.url);

/**
 * Folders whose Markdown files are not texts of the brand: generated, installed, ephemeral, or of others.
 */
const SKIPPED = /^(?:node_modules|dist|coverage|\.turbo|fonts)\//;

/**
 * Files that are not written by the rules of the writing guide: the fixed text of the MIT license.
 */
const EXEMPT = new Set(['LICENSE.md']);

/**
 * Words to avoid ([writing](../docs/writing.md#words-to-avoid)), except "just", which is fine as "exactly".
 */
const AVOIDED =
  /\b(?:simple|simply|easy|obviously|in order to|ultimate|blazing-fast|lightning-fast|magic|magically|please|we|our)\b|\b(?:e\.g|i\.e|etc)\./i;

/**
 * Contractions, told apart from possessives.
 */
const CONTRACTION = /\b\w+n't\b|\b\w+'(?:re|ve|ll|m|d)\b|\b(?:it|that|there|what|here|who|let)'s\b/i;

/**
 * Fixed expressions that keep their form ([writing](../docs/writing.md#voice)).
 */
const FIXED = /\bdo's and don'ts\b|^\| Do +\| Don't +\|/gim;

/**
 * Words that stay lowercase in Title Case unless they come first or last: articles, coordinating conjunctions, and
 * prepositions of up to four letters.
 */
const SMALL_WORDS = new Set(
  'a an the and but for nor or so yet as at by down from in into like near of off on onto out over past per than to up upon via with'.split(
    ' ',
  ),
);

/**
 * Small words that are also the particles of phrasal verbs, capitalized then: "Set Up". The test accepts both cases.
 */
const PARTICLES = new Set(['down', 'in', 'off', 'on', 'out', 'over', 'up']);

/**
 * Reads the Markdown files of the repository that follow the writing guide.
 *
 * @returns The texts by path relative to the root, sorted by path.
 */
async function readTexts(): Promise<ReadonlyMap<string, string>> {
  // Walked by hand, so the skipped folders are never entered while other tests write into them.
  const walk = async (folder: string): Promise<string[]> => {
    const entries = await readdir(new URL(folder, ROOT), { withFileTypes: true });
    const found = await Promise.all(
      entries.map(async entry => {
        const path = `${folder}${entry.name}`;
        if (entry.isDirectory()) return SKIPPED.test(`${path}/`) ? [] : walk(`${path}/`);
        return path.endsWith('.md') && !EXEMPT.has(path) ? [path] : [];
      }),
    );
    return found.flat();
  };
  const paths = (await walk('')).toSorted((a, b) => a.localeCompare(b));
  return new Map(
    await Promise.all(paths.map(async path => [path, await readFile(new URL(path, ROOT), 'utf8')] as const)),
  );
}

const TEXTS = await readTexts();

/**
 * Lists the Markdown files of the repository that follow the writing guide.
 *
 * @returns The paths relative to the root.
 */
function texts(): string[] {
  return [...TEXTS.keys()];
}

/**
 * Returns a text.
 *
 * @param path - The path relative to the root.
 * @returns The Markdown.
 */
function textOf(path: string): string {
  return TEXTS.get(path) ?? '';
}

/**
 * Removes what the rules do not apply to: code, link targets, HTML, fixed expressions, the rows of tables of
 * counterexamples, the commit hashes of changelog entries, and quoted text, which keeps its form. Inline code becomes a word, so headings keep their words.
 * Code blocks and tables keep their line breaks, so the reported line numbers stay right.
 *
 * @param text - The Markdown.
 * @returns The prose.
 */
function prose(text: string): string {
  let rest = text
    .replaceAll(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, block => block.replaceAll(/[^\n]/g, ''))
    .replaceAll(/^\| (?:Instead of|Avoid) [\s\S]*?(?=^[^|])/gm, table => table.replaceAll(/[^\n]/g, ''))
    .replaceAll(/^(\s*- )[0-9a-f]{7,40}: /gm, '$1')
    .replaceAll(/`[^`\n]*`/g, 'Code')
    .replaceAll(/\]\([^)]*\)/g, ']');
  // Repeated until no tag is left, so none can form from the rest of another.
  let previous: string;
  do {
    previous = rest;
    rest = rest.replaceAll(/<[^>\n]*>/g, '');
  } while (rest !== previous);
  return rest.replaceAll(FIXED, '').replaceAll(/"[^"\n]*"/g, '');
}

/**
 * Reads the prose of a text.
 *
 * @param path - The path relative to the root.
 * @returns The prose.
 */
function proseOf(path: string): string {
  return prose(textOf(path));
}

/**
 * Finds the words of a heading that break Title Case.
 *
 * @param heading - The text of the heading.
 * @returns The words in the wrong case.
 */
function titleCaseErrors(heading: string): string[] {
  const tokens = heading.replaceAll(/`[^`]*`/g, 'Code').split(/\s+/);
  const first = tokens.findIndex(word => /^\p{L}/u.test(word));
  return tokens.filter((word, index) => {
    if (!/^\p{L}/u.test(word)) return false;
    const edge = index === first || index === tokens.length - 1 || (tokens[index - 1] ?? '').endsWith(':');
    return word.split('-').some(part => {
      const bare = part.replaceAll(/[^\p{L}’']/gu, '');
      if (bare === '' || /\p{Lu}.*\p{Lu}|^\p{Ll}+\p{Lu}/u.test(bare)) return false;
      const small = SMALL_WORDS.has(bare.toLowerCase());
      if (small && !edge && PARTICLES.has(bare.toLowerCase())) return false;
      return small && !edge ? bare !== bare.toLowerCase() : !/^\p{Lu}/u.test(bare);
    });
  });
}

/**
 * Runs a check over every line of prose and collects the hits.
 *
 * @param find - Returns the problem of a line, if any.
 * @returns One entry per hit, with path and line number.
 */
function collect(find: (line: string, path: string) => string | undefined): string[] {
  const hits: string[] = [];
  for (const path of texts()) {
    const lines = proseOf(path).split('\n');
    for (const [index, line] of lines.entries()) {
      const hit = find(line, path);
      if (hit) hits.push(`${path}:${index + 1}: ${hit}`);
    }
  }
  return hits;
}

/**
 * The most words a sentence may have ([writing](../docs/writing.md#sentences-and-paragraphs)).
 */
const MAX_WORDS = 30;

/**
 * Splits the prose of a text into paragraphs and list items, without headings and tables.
 *
 * @param text - The prose of a text.
 * @returns Each block with the line it starts on and its lines joined by spaces.
 */
function blocks(text: string): { line: number; text: string }[] {
  const found: { line: number; text: string }[] = [];
  let current: { line: number; parts: string[] } | undefined;
  const close = (): void => {
    if (current) found.push({ line: current.line, text: current.parts.join(' ') });
    current = undefined;
  };
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#') || line.startsWith('|')) {
      close();
      continue;
    }
    if (/^(?:[-*>]|\d+\.) /.test(line)) close();
    current ??= { line: index + 1, parts: [] };
    current.parts.push(line.replace(/^(?:[-*>]|\d+\.) /, ''));
  }
  close();
  return found;
}

/**
 * Finds the sentences of a text that have more than the most words.
 *
 * @param text - The prose of a text.
 * @returns The line and the word count of each long sentence.
 */
function longSentences(text: string): { line: number; words: number }[] {
  return blocks(text).flatMap(block =>
    block.text
      .split(/(?<=[.!?])\s+/)
      .map(sentence => sentence.split(/\s+/).filter(word => /[\p{L}\d]/u.test(word)).length)
      .filter(words => words > MAX_WORDS)
      .map(words => ({ line: block.line, words })),
  );
}

/**
 * A top-level item of a list: the line it starts on, its own lines without nested lists, and whether a blank line
 * stands before it.
 */
interface ListItem {
  line: number;
  lines: string[];
  spaced: boolean;
}

/**
 * Finds the top-level lists of a text.
 *
 * @param text - The prose of a text.
 * @returns Each list as its items.
 */
function lists(text: string): ListItem[][] {
  const found: ListItem[][] = [];
  let list: ListItem[] = [];
  let blank = false;
  let nested = false;
  const close = (): void => {
    if (list.length > 0) found.push(list);
    list = [];
  };
  for (const [index, line] of text.split('\n').entries()) {
    const item = /^(?:-|\d+\.) (.*)$/.exec(line);
    if (item) {
      list.push({ line: index + 1, lines: [item[1]], spaced: list.length > 0 && blank });
      nested = false;
    } else if (line.trim() === '') {
      blank = true;
      continue;
    } else if (/^\s/.test(line) && list.length > 0) {
      nested ||= /^\s+(?:-|\d+\.) /.test(line);
      if (!nested) list.at(-1)?.lines.push(line.trim());
    } else {
      close();
    }
    blank = false;
  }
  close();
  return found;
}

/**
 * Finds the lists of a text whose items end differently: some with a period or semicolon, others without.
 *
 * @param text - The prose of a text.
 * @returns The lines where such lists start.
 */
function unevenEnds(text: string): number[] {
  return lists(text)
    .filter(items => items.some(({ lines }) => !/^\*\*(?:Status|Date):\*\*/.test(lines[0] ?? '')))
    .filter(items => {
      const ends = items
        .map(({ lines }) => (lines.at(-1) ?? '').replace(/["”’)\s]+$/, '').at(-1) ?? '')
        .filter(end => end !== ':');
      return new Set(ends.map(end => /[.;]/.test(end))).size > 1;
    })
    .map(items => items[0]?.line ?? 0);
}

/**
 * Finds the lists of a text with blank lines between some items only, or without them although an item takes more
 * than one line.
 *
 * @param text - The prose of a text.
 * @returns The lines where such lists start.
 */
function unevenSpacing(text: string): number[] {
  return lists(text)
    .filter(items => {
      const gaps = items.slice(1).map(({ spaced }) => spaced);
      const long = items.some(({ lines }) => lines.length > 1);
      return new Set(gaps).size > 1 || (long && gaps.includes(false));
    })
    .map(items => items[0]?.line ?? 0);
}

/**
 * Finds the rows of tables whose number of cells differs from the header, as an unescaped `|` in a cell does.
 *
 * @param text - The Markdown, with code blocks blanked.
 * @returns The lines of such rows.
 */
function unevenRows(text: string): number[] {
  const cells = (row: string): number => row.replaceAll(String.raw`\|`, '').split('|').length;
  const found: number[] = [];
  let header: number | undefined;
  for (const [index, line] of text.split('\n').entries()) {
    if (!line.startsWith('|')) {
      header = undefined;
      continue;
    }
    header ??= cells(line);
    if (cells(line) !== header) found.push(index + 1);
  }
  return found;
}

describe('texts', () => {
  it('avoid the words to avoid', () => {
    expect(
      collect((line, path) =>
        // The table of the writing guide lists the words themselves.
        path === 'docs/writing.md' && line.startsWith('|') ? undefined : AVOIDED.exec(line)?.[0],
      ),
    ).toEqual([]);
  });

  it('use no contractions', () => {
    expect(collect(line => CONTRACTION.exec(line)?.[0])).toEqual([]);
  });

  it('set headings in Title Case', () => {
    expect(
      collect((line, path) => {
        // Changesets writes the headings of the changelog: the package name, the versions, and the kinds of changes.
        const heading = path === 'CHANGELOG.md' ? undefined : /^#{1,6} (.+)$/.exec(line)?.[1];
        const errors = heading ? titleCaseErrors(heading) : [];
        return errors.length > 0 ? errors.join(', ') : undefined;
      }),
    ).toEqual([]);
  });

  it('end bold lead-ins with a colon inside the bold', () => {
    expect(collect(line => /\*\*[^*\n]+\*\*:/.exec(line)?.[0])).toEqual([]);
  });

  it('keep sentences to 30 words', () => {
    const hits = texts().flatMap(path =>
      longSentences(proseOf(path)).map(({ line, words }) => `${path}:${line}: ${words} words`),
    );
    expect(hits).toEqual([]);
  });

  it('end the items of a list alike', () => {
    expect(texts().flatMap(path => unevenEnds(proseOf(path)).map(line => `${path}:${line}`))).toEqual([]);
  });

  it('separate the items of a list alike', () => {
    expect(
      texts()
        // The agent rules keep their lists compact (writing guide, formatting).
        .filter(path => path !== 'AGENTS.md')
        .flatMap(path => unevenSpacing(proseOf(path)).map(line => `${path}:${line}`)),
    ).toEqual([]);
  });

  it('give every row of a table the cells of its header', () => {
    const hits = texts().flatMap(path => {
      const text = textOf(path).replaceAll(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, block => block.replaceAll(/[^\n]/g, ''));
      return unevenRows(text).map(line => `${path}:${line}`);
    });
    expect(hits).toEqual([]);
  });

  it('set units at the number', () => {
    const hits = texts().flatMap(path => {
      const text = proseOf(path);
      return [...text.matchAll(/\d\s+(?:px|mm)\b/g)].map(
        match => `${path}:${text.slice(0, match.index).split('\n').length}: ${match[0].replaceAll(/\s+/g, ' ')}`,
      );
    });
    expect(hits).toEqual([]);
  });
});

describe('longSentences', () => {
  it('counts the words of each sentence of a block', () => {
    const long = Array.from({ length: 31 }, () => 'word').join(' ');
    expect(longSentences(`Short one. ${long}.`)).toEqual([{ line: 1, words: 31 }]);
    expect(longSentences(`# ${long}\n\n| ${long} |`)).toEqual([]);
    expect(longSentences(`- ${long.slice(0, 50)}\n- ${long.slice(0, 50)}`)).toEqual([]);
    expect(longSentences(`Intro.\n\n${long.slice(0, 100)}\n${long.slice(0, 100)}.`)).toEqual([{ line: 3, words: 40 }]);
  });

  it('does not count the commit hash of a changelog entry', () => {
    const thirty = Array.from({ length: 30 }, () => 'word').join(' ');
    expect(longSentences(prose(`- 5defbf8: ${thirty}.`))).toEqual([]);
    expect(longSentences(`- 5defbf8: ${thirty}.`)).toEqual([{ line: 1, words: 31 }]);
  });
});

describe('unevenRows', () => {
  it('finds a row split by a pipe in a cell', () => {
    expect(unevenRows('| A | B |\n| - | - |\n| `s|i` | x |\n')).toEqual([3]);
    const escaped = ['| A | B |', '| - | - |', String.raw`| \`s\|i\` | x |`, ''].join('\n');
    expect(unevenRows(escaped)).toEqual([]);
  });
});

describe('list checks', () => {
  it('find lists whose items end differently', () => {
    expect(unevenEnds('- One.\n- Two\n')).toEqual([1]);
    expect(unevenEnds('- One;\n- Two.\n\nText.\n\n- one\n- two\n')).toEqual([]);
    expect(unevenEnds('- **Status:** accepted\n- **Date:** today\n')).toEqual([]);
  });

  it('find lists with uneven blank lines', () => {
    expect(unevenSpacing('- one\n- two\n\n- three\n')).toEqual([1]);
    expect(unevenSpacing('- one that\n  goes on\n- two\n')).toEqual([1]);
    expect(unevenSpacing('- one\n  - nested\n  - nested\n- two\n')).toEqual([]);
    expect(unevenSpacing('- one that\n  goes on\n\n- two\n')).toEqual([]);
  });
});

describe('titleCaseErrors', () => {
  it('finds lowercase words and capitalized small words', () => {
    expect(titleCaseErrors('Why One Project per Size')).toEqual([]);
    expect(titleCaseErrors('How to Release')).toEqual([]);
    expect(titleCaseErrors('How to Set Up the Brand Kit')).toEqual([]);
    expect(titleCaseErrors('Symbols on a Ground')).toEqual([]);
    expect(titleCaseErrors('Round 4: An `s` With a Cut')).toEqual(['With']);
    expect(titleCaseErrors('Read-only Files Of the Brand')).toEqual(['Read-only', 'Of']);
    expect(titleCaseErrors('Changes to Think About')).toEqual([]);
    expect(titleCaseErrors('Configure `pnpm` for macOS')).toEqual([]);
    expect(titleCaseErrors('6. The `s` as an `8` of Circles')).toEqual([]);
  });
});
