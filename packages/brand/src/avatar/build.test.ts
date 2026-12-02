import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import process from 'node:process';

import { readIco } from '@simbo/ico';
import { PNG_COLOR_TYPE, readChunks, readHeader, writeChunks } from '@simbo/png-utils';

import { encodePng } from '../lib/pixels.ts';
import { runAsScript } from '../lib/script.ts';

import { AVATAR_DIRECTORY, buildAvatar, checkExport, exportName, OUTPUTS, parseExportName } from './build.ts';
import { webTargets } from './web.ts';

/**
 * Paints a test export: C44 everywhere, or a C44 disc with a transparent margin.
 *
 * @param size - The size in pixels.
 * @param round - Whether to paint the round crop.
 * @param edge - The color of the top row of a square export.
 * @returns The PNG file.
 */
async function paint(size: number, round: boolean, edge: readonly number[] = [204, 68, 68, 255]): Promise<Buffer> {
  const pixels = Buffer.alloc(size * size * 4);
  const radius = size / 2 - 1;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) <= radius;
      const color = !round && y === 0 ? edge : [204, 68, 68, round && !inside ? 0 : 255];
      pixels.set(color, (y * size + x) * 4);
    }
  }
  return encodePng({ width: size, height: size, pixels }, { alpha: round });
}

describe('export names', () => {
  it('names and parses square and round exports', async () => {
    expect(exportName(512, false)).toBe('simbo-avatar-512.png');
    expect(exportName(64, true)).toBe('simbo-avatar-round-64.png');
    expect(parseExportName('simbo-avatar-round-2048.png')).toEqual({ size: 2048, round: true });
    expect(parseExportName('simbo-avatar-180.png')).toEqual({ size: 180, round: false });
    expect(parseExportName('simbo-avatar.png')).toBeUndefined();
  });
});

describe('checkExport', () => {
  it('accepts clean square and round exports', async () => {
    expect(await checkExport('simbo-avatar-32.png', await paint(32, false))).toEqual([]);
    expect(await checkExport('simbo-avatar-round-32.png', await paint(32, true))).toEqual([]);
  });

  it('allows a difference of 1 per channel at the top edge', async () => {
    expect(await checkExport('simbo-avatar-32.png', await paint(32, false, [205, 67, 68, 255]))).toEqual([]);
  });

  it('finds a fringe or transparency at the top edge of a square export', async () => {
    expect(await checkExport('simbo-avatar-32.png', await paint(32, false, [215, 64, 61, 255]))).toEqual([
      'simbo-avatar-32.png: the top edge is not C44',
    ]);
    const transparent = await encodePng({ width: 32, height: 32, pixels: Buffer.alloc(32 * 32 * 4) }, { alpha: true });
    expect(await checkExport('simbo-avatar-32.png', transparent)).toContain(
      'simbo-avatar-32.png: a square export must be opaque',
    );
  });

  it('lets the circle of the 32 px export fill the canvas', async () => {
    const filled = await encodePng({ width: 32, height: 32, pixels: Buffer.alloc(32 * 32 * 4, 255) }, { alpha: true });
    expect(await checkExport('simbo-avatar-round-32.png', filled)).toEqual([]);
    const filled64 = await encodePng(
      { width: 64, height: 64, pixels: Buffer.alloc(64 * 64 * 4, 255) },
      { alpha: true },
    );
    expect(await checkExport('simbo-avatar-round-64.png', filled64)).toEqual([
      'simbo-avatar-round-64.png: the circle touches the edge',
    ]);
  });

  it('finds a round export without transparency that touches the edge', async () => {
    expect(await checkExport('simbo-avatar-round-64.png', await paint(64, false))).toEqual([
      'simbo-avatar-round-64.png: a round export needs transparency',
      'simbo-avatar-round-64.png: the circle touches the edge',
    ]);
  });

  it('finds a wrong size, a palette image, and a foreign color profile', async () => {
    expect(await checkExport('simbo-avatar-64.png', await paint(32, false))).toEqual([
      'simbo-avatar-64.png: 32×32 instead of 64',
    ]);
    const [header, ...rest] = readChunks(await paint(4, false));
    const indexed = Uint8Array.from(header.data);
    indexed[9] = PNG_COLOR_TYPE.indexedColor;
    const paletteFile = writeChunks([{ type: 'IHDR', data: indexed }, ...rest]);
    expect(await checkExport('simbo-avatar-4.png', paletteFile)).toEqual([
      'simbo-avatar-4.png: not an 8-bit true color PNG',
    ]);
    const chunks = readChunks(await paint(4, false));
    chunks.splice(1, 0, { type: 'iCCP', data: Buffer.from('Display P3\0\0x') });
    expect(await checkExport('simbo-avatar-4.png', writeChunks(chunks))).toEqual([
      'simbo-avatar-4.png: color profile "Display P3" is not sRGB',
    ]);
    expect(await checkExport('other.png', await paint(4, false))).toEqual(['other.png: not an export of simbo-avatar']);
  });
});

describe('buildAvatar', () => {
  const exports = new Map<string, Buffer>();
  let files: Record<string, Uint8Array> = {};

  beforeAll(async () => {
    for (const { size, round } of Object.values(OUTPUTS)) {
      exports.set(exportName(size, round), await paint(size, round));
    }
    files = await buildAvatar(name => exports.get(name) ?? Buffer.alloc(0));
  });

  it('builds the four avatar files, the three icons, and the PNG fallbacks of the web versions', async () => {
    const paths = Object.keys(files);
    expect(paths.filter(path => !path.startsWith('web/')).toSorted((a, b) => a.localeCompare(b))).toEqual([
      'icons/apple-touch-icon.png',
      'icons/favicon.ico',
      'icons/favicon.png',
      'simbo-avatar-large-round.png',
      'simbo-avatar-large.png',
      'simbo-avatar-round.png',
      'simbo-avatar.png',
    ]);
    expect(paths.filter(path => path.startsWith('web/'))).toHaveLength(8);
    expect(files['web/simbo-avatar-round-256.png']).toEqual(exports.get('simbo-avatar-round-256.png'));
  });

  it('copies the exports unchanged', async () => {
    for (const [path, source] of [
      ['simbo-avatar.png', 'simbo-avatar-512.png'],
      ['simbo-avatar-large-round.png', 'simbo-avatar-round-2048.png'],
      ['icons/favicon.png', 'simbo-avatar-round-64.png'],
    ] as const) {
      expect(files[path], path).toEqual(exports.get(source));
    }
  });

  it('wraps the 32 px export in an ICO and keeps the touch icon in RGB', async () => {
    const frames = readIco(files['icons/favicon.ico'] ?? new Uint8Array(0));
    expect(frames.map(({ width, format }) => ({ width, format }))).toEqual([{ width: 32, format: 'png' }]);
    expect(readHeader(files['icons/apple-touch-icon.png'] ?? Buffer.alloc(0)).colorType).toBe(PNG_COLOR_TYPE.trueColor);
  });

  it('converts an RGBA touch icon to RGB', async () => {
    const rgba = await encodePng(
      { width: 180, height: 180, pixels: Buffer.alloc(180 * 180 * 4, 255) },
      { alpha: true },
    );
    const built = await buildAvatar(name =>
      name === 'simbo-avatar-180.png' ? rgba : (exports.get(name) ?? Buffer.alloc(0)),
    );
    expect(readHeader(built['icons/apple-touch-icon.png'] ?? Buffer.alloc(0)).colorType).toBe(PNG_COLOR_TYPE.trueColor);
  });
});

describe('the files in avatar/', () => {
  it('holds no file that no build makes', async () => {
    const made = [
      ...Object.keys(OUTPUTS),
      ...webTargets(exportName).map(({ path }) => path),
      'web/README.md',
      'web/manifest.json',
    ];
    const found = (await readdir(AVATAR_DIRECTORY, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
      .map(entry => relative(AVATAR_DIRECTORY, join(entry.parentPath, entry.name)))
      .filter(path => !path.startsWith('source/'));
    expect(new Set(found)).toEqual(new Set(made));
  });
});

describe('build.ts as a script', () => {
  const writeFiles = vi.fn();
  const write = vi.fn();
  let problems: string[] = [];

  beforeEach(() => {
    problems = [];
    vi.doMock('node:fs/promises', async importOriginal => {
      const fs = await importOriginal<typeof import('node:fs/promises')>();
      return { ...fs, default: fs, writeFile: write, mkdir: vi.fn() };
    });
    vi.doMock('../lib/exports.ts', async importOriginal => ({
      ...(await importOriginal<typeof import('../lib/exports.ts')>()),
      // The real exports, read without checks, with the problems of the test.
      cleanAndCheckExports: async (directory: string) => {
        const names = (await readdir(directory)).filter(name => name.endsWith('.png'));
        const files = await Promise.all(
          names.map(async name => [name, await readFile(join(directory, name))] as const),
        );
        return { problems, files: new Map(files) };
      },
      writeFiles,
    }));
    vi.doMock('./web.ts', async importOriginal => ({
      ...(await importOriginal<typeof import('./web.ts')>()),
      // One web version is out of date; it is encoded without sharp.
      staleTargets: <T>(targets: readonly T[]): T[] => targets.slice(0, 1),
      encodeWeb: async () => Buffer.from('web'),
    }));
  });

  afterEach(() => {
    vi.doUnmock('node:fs/promises');
    vi.doUnmock('../lib/exports.ts');
    vi.doUnmock('./web.ts');
    vi.resetModules();
    vi.restoreAllMocks();
    writeFiles.mockReset();
    write.mockReset();
    process.exitCode = undefined;
  });

  it('writes the avatar files, the stale web versions, and the manifest', async () => {
    const output = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(writeFiles).toHaveBeenCalledOnce();
    expect(write.mock.calls.at(-1)?.[0]).toMatch(/web\/manifest\.json$/);
    expect(output).toHaveBeenCalledWith(expect.stringMatching(/^made web\//));
    expect(process.exitCode).toBeUndefined();
  });

  it('reports problems of the exports and writes nothing', async () => {
    problems = ['simbo-avatar-512.png: not square'];
    const error = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(error).toHaveBeenCalledWith('simbo-avatar-512.png: not square\n');
    expect(writeFiles).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
