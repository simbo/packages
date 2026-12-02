import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { runAsScript } from '../lib/script.ts';

import { buildIcons, readBitmaps } from './icons.ts';

const read = await readBitmaps();

describe('buildIcons', () => {
  it('reproduces the bitmap files of the artwork from their bitmaps', async () => {
    const same = await Promise.all(
      Object.entries(await buildIcons(read)).map(
        async ([path, content]) =>
          [
            path,
            Buffer.compare(content, await readFile(new URL(`../../artwork/${path}`, import.meta.url))) === 0,
          ] as const,
      ),
    );
    for (const [path, equal] of same) expect(equal, path).toBe(true);
  });

  it('rejects a favicon bitmap of another size', async () => {
    await expect(buildIcons(name => read(name === 'favicon-48.png' ? 'favicon-32.png' : name))).rejects.toThrow(
      'favicon-48.png: 32×32 instead of 48',
    );
  });
});

describe('bitmaps', () => {
  it('were rendered from the current favicon, app icons, and symbol', async () => {
    const sources = JSON.parse(
      await readFile(new URL('../../artwork/source/bitmaps/sources.json', import.meta.url), 'utf8'),
    ) as Record<string, string>;
    expect(new Set(Object.keys(sources))).toEqual(
      new Set(['icons/app-icon-square.svg', 'icons/app-icon.svg', 'icons/favicon.svg', 'colorways/symbol-c44.svg']),
    );
    for (const [path, hash] of Object.entries(sources)) {
      const svg = await readFile(new URL(`../../artwork/${path}`, import.meta.url));
      expect(createHash('sha256').update(svg).digest('hex'), `${path}: render the bitmaps again`).toBe(hash);
    }
  });
});

describe('icons.ts as a script', () => {
  const write = vi.fn();
  const mkdir = vi.fn();

  beforeEach(() => {
    vi.doMock('node:fs/promises', async importOriginal => {
      const fs = await importOriginal<typeof import('node:fs/promises')>();
      return { ...fs, default: fs, writeFile: write, mkdir };
    });
  });

  afterEach(() => {
    vi.doUnmock('node:fs/promises');
    vi.resetModules();
    write.mockReset();
    mkdir.mockReset();
  });

  it('writes the bitmap files into the artwork', async () => {
    await runAsScript(new URL('icons.ts', import.meta.url), () => vi.resetModules());
    const targets = write.mock.calls.map(([target]) => target as string);
    expect(targets).toEqual(
      [
        'icons/favicon.ico',
        'icons/apple-touch-icon.png',
        'icons/app-icon-512.png',
        'colorways/symbol-c44-512.png',
        'icons/app-icon-1024.png',
        'colorways/symbol-c44-1024.png',
      ].map(path => fileURLToPath(new URL(`../../artwork/${path}`, import.meta.url))),
    );
  });
});
