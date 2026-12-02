import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { runAsScript } from '../lib/script.ts';

import { pack, packageManifest, pinLinks, REPOSITORY, rewriteLinks, WORKSPACE } from './pack.ts';

const AT = `${REPOSITORY}/blob/@simbo/brand/v1.2.3/${WORKSPACE}`;

/**
 * Tells whether a file or folder exists.
 *
 * @param path - The path.
 * @returns Whether it exists.
 */
async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

describe('rewriteLinks', () => {
  const packed: Record<string, string> = {
    'LICENSE.md': 'LICENSE.md',
    artwork: 'artwork',
    'artwork/symbol.svg': 'artwork/symbol.svg',
    'docs/policy.md': 'docs/policy.md',
    'kit/README.md': 'README.md',
  };
  const inPackage = (path: string): string | undefined => packed[path];

  it('keeps links inside the package and external links', () => {
    const text = '[a](LICENSE.md) [b](https://example.com/x.md) [c](artwork/) [d](#contents)';
    expect(rewriteLinks(text, 'README.md', 'README.md', 'v1.0.0', inPackage)).toBe(text);
  });

  it('points links outside the package to the release tag, files to blob and folders to tree', () => {
    const text = '[a](docs/artwork.md#symbol) [b](avatar/source/)';
    expect(rewriteLinks(text, 'README.md', 'README.md', '@simbo/brand/v1.0.0', inPackage)).toBe(
      `[a](${REPOSITORY}/blob/@simbo/brand/v1.0.0/${WORKSPACE}/docs/artwork.md#symbol) ` +
        `[b](${REPOSITORY}/tree/@simbo/brand/v1.0.0/${WORKSPACE}/avatar/source)`,
    );
  });

  it('points a link to the root of the workspace to the folder of the workspace at the release tag', () => {
    expect(rewriteLinks('[a](../)', 'kit/README.md', 'README.md', 'v1.0.0', inPackage)).toBe(
      `[a](${REPOSITORY}/tree/v1.0.0/${WORKSPACE})`,
    );
  });

  it('resolves links relative to the file in the workspace', () => {
    expect(
      rewriteLinks('[a](../artwork.md) [b](policy.md)', 'docs/guide.md', 'docs/guide.md', 'v2.3.4', inPackage),
    ).toBe(`[a](${REPOSITORY}/blob/v2.3.4/${WORKSPACE}/artwork.md) [b](policy.md)`);
  });

  it('makes links relative to the file in the package when it moves', () => {
    const text = '[a](../LICENSE.md#mit) [b](../artwork/) [c](README.md)';
    expect(rewriteLinks(text, 'kit/README.md', 'README.md', 'v1.0.0', inPackage)).toBe(
      '[a](LICENSE.md#mit) [b](artwork/) [c](README.md)',
    );
  });

  it('removes comments', () => {
    expect(rewriteLinks('<!-- a note -->\n\n# Title', 'README.md', 'README.md', 'v1.0.0', inPackage)).toBe('# Title');
  });

  it('keeps external links in angle brackets, also with parentheses', () => {
    const text = '[Braun](<https://en.wikipedia.org/wiki/Braun_(company)>): clear';
    expect(rewriteLinks(text, 'docs/references.md', 'docs/references.md', 'v1.0.0', inPackage)).toBe(text);
  });

  it('fits the sources and links of HTML elements', () => {
    const text =
      '<a href="https://simbo.de"><img alt="" src="../artwork/symbol.svg"></a> <img src="../avatar/source/a.png">';
    expect(rewriteLinks(text, 'kit/README.md', 'README.md', 'v1.0.0', inPackage)).toBe(
      `<a href="https://simbo.de"><img alt="" src="artwork/symbol.svg"></a> ` +
        `<img src="${REPOSITORY}/blob/v1.0.0/${WORKSPACE}/avatar/source/a.png">`,
    );
  });

  it('rewrites relative links in angle brackets', () => {
    expect(
      rewriteLinks('[a](<../LICENSE.md#mit>) [b](<artwork.md>)', 'docs/guide.md', 'docs/guide.md', 'v1.0.0', inPackage),
    ).toBe(`[a](<../LICENSE.md#mit>) [b](<${REPOSITORY}/blob/v1.0.0/${WORKSPACE}/docs/artwork.md>)`);
  });

  it('leaves code blocks and code spans as they are', () => {
    const text = [
      '[a](artwork.md) `[b](artwork.md)`',
      '',
      '- Item:',
      '',
      '  ```md',
      '  The full texts are in [`LICENSE.md`](LICENSE.md). <!-- kept -->',
      '  ```',
      '',
      '~~~',
      '[c](artwork.md)',
      '~~~',
      '',
      '[d](artwork.md)',
    ].join('\n');
    const artwork = `${REPOSITORY}/blob/v1.0.0/${WORKSPACE}/docs/artwork.md`;
    const lines = text.split('\n');
    const expected = [`[a](${artwork}) \`[b](artwork.md)\``, ...lines.slice(1, -1), `[d](${artwork})`].join('\n');
    expect(rewriteLinks(text, 'docs/guide.md', 'docs/guide.md', 'v1.0.0', inPackage)).toBe(expected);
  });

  it('rewrites a link whose text is a code span', () => {
    expect(rewriteLinks('See [`LICENSE.md`](../LICENSE.md).', 'docs/guide.md', 'docs/guide.md', 'v1', inPackage)).toBe(
      'See [`LICENSE.md`](../LICENSE.md).',
    );
  });
});

describe('pinLinks', () => {
  it('points links to the workspace on the default branch to the release tag', () => {
    const text = `Rules: ${REPOSITORY}/tree/main/${WORKSPACE}, ${REPOSITORY}/blob/main/${WORKSPACE}/docs/color.md`;
    expect(pinLinks(text, 'v1.0.0')).toBe(
      `Rules: ${REPOSITORY}/tree/v1.0.0/${WORKSPACE}, ${REPOSITORY}/blob/v1.0.0/${WORKSPACE}/docs/color.md`,
    );
  });

  it('keeps other links', () => {
    const text = `${REPOSITORY}/tree/main/packages/other ${REPOSITORY}/blob/v0.1.0/${WORKSPACE}/README.md`;
    expect(pinLinks(text, 'v1.0.0')).toBe(text);
  });
});

describe('packageManifest', () => {
  it('keeps the fields of the package and drops the prefix dist/ from the exports', () => {
    const workspace = {
      name: '@simbo/brand',
      version: '1.2.3',
      license: 'SEE LICENSE IN LICENSE.md',
      repository: { type: 'git', url: 'git+https://github.com/simbo/packages.git', directory: WORKSPACE },
      exports: { './package.json': './package.json', './tokens': './dist/tokens/a.json', './*': './dist/*' },
      files: ['dist'],
      publishConfig: { directory: 'dist', linkDirectory: false },
      scripts: { build: 'node src/kit/pack.ts' },
      devDependencies: { sharp: '^0.35.5' },
    };
    expect(packageManifest(workspace)).toStrictEqual({
      name: '@simbo/brand',
      version: '1.2.3',
      license: 'SEE LICENSE IN LICENSE.md',
      repository: workspace.repository,
      exports: { './package.json': './package.json', './tokens': './tokens/a.json', './*': './*' },
      files: [
        'avatar',
        'artwork',
        'bots',
        'tokens',
        'graphics',
        'docs',
        'README.md',
        'LICENSE.md',
        'BRAND-USAGE.md',
        'CHANGELOG.md',
      ],
    });
  });
});

describe('pack', () => {
  let root = '';

  const write = async (path: string, content = ''): Promise<void> => {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), content);
  };

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'brand-pack-'));
    await write(
      'package.json',
      JSON.stringify({
        name: '@simbo/brand',
        version: '1.2.3',
        exports: { './*': './dist/*' },
        scripts: { build: '' },
      }),
    );
    await write(
      'kit/README.md',
      `<!-- template -->\n[License](../LICENSE.md) [Guide](${REPOSITORY}/blob/v1.2.3/docs/artwork.md) [Readme](../README.md)\n`,
    );
    await write('README.md', '# Repository');
    await write('LICENSE.md', '[Policy](BRAND-USAGE.md)');
    await write('BRAND-USAGE.md', '[Rules](docs/artwork.md)');
    await write('docs/avatar.md', '[Figure](../artwork/figures/a.svg) [Sources](../avatar/source/README.md)');
    await write('docs/README.md', '[Kit](../kit/README.md) [Repository](../README.md)');
    await write('avatar/web/README.md', '[Guide](../../docs/avatar.md) [Policy](../../BRAND-USAGE.md)');
    const empty = [
      'avatar/simbo-avatar.png',
      'avatar/icons/favicon.ico',
      'avatar/web/simbo-avatar-128.avif',
      'avatar/web/manifest.json',
      'avatar/source/01_original/a.png',
      'artwork/symbol.svg',
      'artwork/colorways/symbol-ink.svg',
      'artwork/exploration/a.svg',
      'artwork/figures/a.svg',
      'artwork/exploration/a.svg',
      'artwork/source/README.md',
      'artwork/.DS_Store',
      'bots/simbo-bot.png',
      'bots/source/exports/simbo-bot-512.png',
      'graphics/social-preview.png',
      'graphics/source/pictures/a.jpg',
      'graphics/readme/showcase.svg',
      'docs/decisions/0001-record.md',
    ];
    await Promise.all(empty.map(async path => write(path)));
    await write(
      'tokens/simbo-brand.tokens.json',
      `{ "$description": "Rules: ${REPOSITORY}/tree/main/${WORKSPACE}" }\n`,
    );
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('packs the files, the guide, and its figures, without sources and the manifest', async () => {
    expect(await pack(root)).toBe('dist');
    const out = join(root, 'dist');
    const packed = [
      'README.md',
      'LICENSE.md',
      'BRAND-USAGE.md',
      'package.json',
      'avatar/simbo-avatar.png',
      'avatar/icons/favicon.ico',
      'avatar/web/README.md',
      'avatar/web/simbo-avatar-128.avif',
      'artwork/symbol.svg',
      'artwork/colorways/symbol-ink.svg',
      'bots/simbo-bot.png',
      'tokens/simbo-brand.tokens.json',
      'graphics/social-preview.png',
      'graphics/readme/showcase.svg',
      'artwork/figures/a.svg',
      'docs/README.md',
      'docs/avatar.md',
      'docs/decisions/0001-record.md',
    ];
    for (const path of packed) expect(await exists(join(out, path)), path).toBe(true);
    const left = [
      'graphics/source',
      'avatar/source',
      'avatar/web/manifest.json',
      'bots/source',
      'artwork/source',
      'artwork/.DS_Store',
      'CHANGELOG.md',
    ];
    for (const path of left) expect(await exists(join(out, path)), path).toBe(false);
  });

  it('writes the manifest of the package, so it is published from dist/', async () => {
    await pack(root);
    const { files, ...manifest } = JSON.parse(await readFile(join(root, 'dist/package.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    expect(manifest).toStrictEqual({ name: '@simbo/brand', version: '1.2.3', exports: { './*': './*' } });
    expect(files).toBeInstanceOf(Array);
  });

  it('names every folder and file of the package in the files of its manifest', async () => {
    await write('CHANGELOG.md', '# simbo-brand');
    await pack(root);
    const out = join(root, 'dist');
    const { files } = JSON.parse(await readFile(join(out, 'package.json'), 'utf8')) as { files: string[] };
    const entries = (await readdir(out)).filter(entry => entry !== 'package.json');
    for (const entry of entries) expect(files, entry).toContain(entry);
  });

  it('includes the changelog once there is one', async () => {
    await write('CHANGELOG.md', '# simbo-brand');
    await pack(root);
    expect(await exists(join(root, 'dist/CHANGELOG.md'))).toBe(true);
  });

  it('rewrites the links of the packed texts', async () => {
    await pack(root);
    const out = join(root, 'dist');
    expect(await readFile(join(out, 'README.md'), 'utf8')).toBe(
      `[License](LICENSE.md) [Guide](${REPOSITORY}/blob/v1.2.3/docs/artwork.md) [Readme](${AT}/README.md)\n`,
    );
    expect(await readFile(join(out, 'LICENSE.md'), 'utf8')).toBe('[Policy](BRAND-USAGE.md)');
    expect(await readFile(join(out, 'avatar/web/README.md'), 'utf8')).toBe(
      '[Guide](../../docs/avatar.md) [Policy](../../BRAND-USAGE.md)',
    );
    expect(await readFile(join(out, 'docs/avatar.md'), 'utf8')).toBe(
      `[Figure](../artwork/figures/a.svg) [Sources](${AT}/avatar/source/README.md)`,
    );
    expect(await readFile(join(out, 'docs/README.md'), 'utf8')).toBe(
      `[Kit](../README.md) [Repository](${AT}/README.md)`,
    );
  });

  it('pins the links of the design tokens to the release tag', async () => {
    await pack(root);
    expect(await readFile(join(root, 'dist/tokens/simbo-brand.tokens.json'), 'utf8')).toBe(
      `{ "$description": "Rules: ${REPOSITORY}/tree/@simbo/brand/v1.2.3/${WORKSPACE}" }\n`,
    );
  });
});

/**
 * The manifest of the workspace, for the release tag of the real package.
 */
const MANIFEST = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')) as Record<
  string,
  string
>;

describe('contents of the brand kit', () => {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  const atTag = ['blob', 'tree'].map(
    kind => `${REPOSITORY}/${kind}/${MANIFEST.name}/v${MANIFEST.version}/${WORKSPACE}`,
  );

  /**
   * Returns the path in the workspace that a link to the release tag points to.
   *
   * @param destination - The destination of the link.
   * @returns The path relative to the workspace, or undefined for any other link.
   */
  const inWorkspace = (destination: string): string | undefined => {
    const prefix = atTag.find(start => destination === start || destination.startsWith(`${start}/`));
    return prefix === undefined ? undefined : destination.slice(prefix.length + 1).replace(/#.*$/, '');
  };

  /**
   * Tells whether a row of the contents table covers a path: the file itself, a folder ending in `/`, or a pattern
   * `<FOLDER>/*.<EXTENSION>` for the files directly in a folder.
   *
   * @param row - The path in the first column of the row.
   * @param path - The path of a packed file.
   * @returns Whether the row covers the file.
   */
  const covers = (row: string, path: string): boolean => {
    if (row.endsWith('/')) return path.startsWith(row);
    const star = row.indexOf('*');
    if (star === -1) return path === row;
    const [prefix, suffix] = [row.slice(0, star), row.slice(star + 1)];
    return path.startsWith(prefix) && path.endsWith(suffix) && !path.slice(prefix.length).includes('/');
  };

  it('documents every packed file in exactly one row of the README, and every row matches a file', async () => {
    const readme = await readFile(join(root, 'kit/README.md'), 'utf8');
    const contents = readme.slice(
      readme.indexOf('## Contents'),
      readme.indexOf('\n## ', readme.indexOf('## Contents') + 1),
    );
    const rows = [...contents.matchAll(/^\| `([^`]+)`/gm)].map(([, row]) => row);
    // Packed apart from dist/, so the test leaves a brand kit packed there as it is.
    const dist = await mkdtemp(join(tmpdir(), 'brand-kit-'));
    const out = join(root, await pack(root, dist));
    const files = (await readdir(out, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile())
      .map(entry =>
        join(entry.parentPath, entry.name)
          .slice(out.length + 1)
          .split(sep)
          .join('/'),
      );

    for (const file of files) {
      expect(
        rows.filter(row => covers(row, file)),
        file,
      ).toHaveLength(1);
    }
    // The changelog exists from the first release on.
    const changelog = await exists(join(root, 'CHANGELOG.md'));
    for (const row of rows) {
      if (row === 'CHANGELOG.md' && !changelog) continue;
      expect(
        files.some(file => covers(row, file)),
        row,
      ).toBe(true);
    }
    await rm(dist, { recursive: true, force: true });
  });

  it('packs texts whose relative links resolve in the package or the workspace and whose other links are whole', async () => {
    const dist = await mkdtemp(join(tmpdir(), 'brand-kit-'));
    const out = join(root, await pack(root, dist));
    const texts = (await readdir(out, { recursive: true, encoding: 'utf8' })).filter(path => path.endsWith('.md'));
    const broken: string[] = [];
    for (const text of texts) {
      // Code blocks and code spans hold examples, not links.
      const markdown = (await readFile(join(out, text), 'utf8'))
        .replaceAll(/^[ \t]*```[\s\S]*?^[ \t]*```/gm, '')
        .replaceAll(/`[^`\n]+`/g, '');
      // A Markdown link or an HTML source or link; the group that did not match joins as empty.
      for (const match of markdown.matchAll(/\]\((<[^>\n]+>|[^)\s]+)\)|\b(?:href|src)="([^"\s]+)"/g)) {
        const destination = match
          .slice(1)
          .join('')
          .replace(/^<(.*)>$/, '$1');
        if (destination.includes('<')) broken.push(`${text}: ${destination}`);
        const source = inWorkspace(destination);
        if (source !== undefined && !(await exists(join(root, source)))) broken.push(`${text}: ${destination}`);
        if (/^[a-z]+:|^#/i.test(destination)) continue;
        const path = join(dirname(join(out, text)), destination.replace(/#.*$/, ''));
        if (!(await exists(path))) broken.push(`${text}: ${destination}`);
      }
    }
    await rm(dist, { recursive: true, force: true });
    expect(broken).toStrictEqual([]);
  });
});

describe('pack.ts as a script', () => {
  beforeEach(() => {
    vi.doMock('node:fs/promises', async importOriginal => {
      const fs = await importOriginal<typeof import('node:fs/promises')>();
      // The packing runs for real but copies and writes nothing.
      return {
        ...fs,
        default: fs,
        cp: vi.fn(),
        mkdir: vi.fn(),
        readdir: vi.fn(async () => []),
        rm: vi.fn(),
        writeFile: vi.fn(),
      };
    });
  });

  afterEach(() => {
    vi.doUnmock('node:fs/promises');
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('prints the path of the packed folder', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    await runAsScript(new URL('pack.ts', import.meta.url), () => vi.resetModules());
    expect(write).toHaveBeenCalledWith('dist\n');
  });
});
