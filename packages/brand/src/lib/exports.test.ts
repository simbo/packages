import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cleanAndCheckExports, exportFileName, parseExportFileName, readerOf, writeFiles } from './exports.ts';
import { encodePng } from './pixels.ts';
import { pngChunk, readChunks, writeChunks } from './png.ts';

describe('export file names', () => {
  it('names and parses exports by prefix', async () => {
    expect(exportFileName('simbo-bot', { size: 512, round: true })).toBe('simbo-bot-round-512.png');
    expect(parseExportFileName('simbo-bot', 'simbo-bot-1024.png')).toEqual({ size: 1024, round: false });
    expect(parseExportFileName('simbo-bot', 'simbo-actions-bot-1024.png')).toBeUndefined();
    expect(parseExportFileName('simbo-actions-bot', 'simbo-actions-bot-round-512.png')).toEqual({
      size: 512,
      round: true,
    });
  });
});

describe('cleanAndCheckExports and writeFiles', () => {
  let directory = '';

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'brand-exports-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('removes metadata from the exports of the given prefixes and checks them', async () => {
    const square = Buffer.alloc(4 * 4 * 4);
    for (let pixel = 0; pixel < 16; pixel++) square.set([204, 68, 68, 255], pixel * 4);
    const chunks = readChunks(await encodePng({ width: 4, height: 4, pixels: square }));
    chunks.splice(1, 0, { type: 'tEXt', data: Buffer.from('Software\0Pixelmator') });
    await writeFile(join(directory, 'simbo-bot-4.png'), writeChunks(chunks));
    await writeFile(join(directory, 'simbo-bot-8.png'), await encodePng({ width: 4, height: 4, pixels: square }));
    await writeFile(join(directory, 'notes.txt'), 'kept as it is');

    const { problems, files } = await cleanAndCheckExports(directory, [{ prefix: 'simbo-bot' }]);
    expect(problems).toEqual(['simbo-bot-8.png: 4×4 instead of 8']);
    const written = await readFile(join(directory, 'simbo-bot-4.png'));
    expect(readChunks(written).map(({ type }) => type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect([...files.keys()]).toEqual(['simbo-bot-4.png', 'simbo-bot-8.png']);
    expect(files.get('simbo-bot-4.png')?.equals(written)).toBe(true);
    expect(await readFile(join(directory, 'notes.txt'), 'utf8')).toBe('kept as it is');
    expect(pngChunk('IEND', Buffer.alloc(0))).toHaveLength(12);
  });

  it('reports metadata instead of removing it when it may not write', async () => {
    const square = Buffer.alloc(4 * 4 * 4);
    for (let pixel = 0; pixel < 16; pixel++) square.set([204, 68, 68, 255], pixel * 4);
    const chunks = readChunks(await encodePng({ width: 4, height: 4, pixels: square }));
    chunks.splice(1, 0, { type: 'tEXt', data: Buffer.from('Software\0Pixelmator') });
    const original = writeChunks(chunks);
    await writeFile(join(directory, 'simbo-bot-4.png'), original);

    const { problems, files } = await cleanAndCheckExports(directory, [{ prefix: 'simbo-bot' }], { write: false });
    expect(problems).toEqual(["simbo-bot-4.png: has metadata; strip it with the owner's consent"]);
    expect((await readFile(join(directory, 'simbo-bot-4.png'))).equals(original)).toBe(true);
    expect(files.get('simbo-bot-4.png')?.equals(original)).toBe(true);
  });

  it('checks the color profile before it removes the metadata', async () => {
    const square = Buffer.alloc(4 * 4 * 4);
    for (let pixel = 0; pixel < 16; pixel++) square.set([204, 68, 68, 255], pixel * 4);
    const chunks = readChunks(await encodePng({ width: 4, height: 4, pixels: square }));
    chunks.splice(1, 0, { type: 'iCCP', data: Buffer.from('Display P3\0\0') });
    await writeFile(join(directory, 'simbo-bot-4.png'), writeChunks(chunks));

    expect((await cleanAndCheckExports(directory, [{ prefix: 'simbo-bot' }])).problems).toEqual([
      'simbo-bot-4.png: color profile "Display P3" is not sRGB',
    ]);
  });

  it('reports missing exports and files that are no PNG', async () => {
    await writeFile(join(directory, 'simbo-bot-4.png'), 'not a PNG');
    const required = [
      { size: 4, round: false },
      { size: 8, round: true },
      { size: 8, round: true },
    ];

    const { problems, files } = await cleanAndCheckExports(directory, [{ prefix: 'simbo-bot', required }]);
    expect(problems).toEqual(['simbo-bot-round-8.png: missing', 'simbo-bot-4.png: not an 8-bit true color PNG']);
    expect(files.get('simbo-bot-4.png')?.toString()).toBe('not a PNG');
    expect(await readFile(join(directory, 'simbo-bot-4.png'), 'utf8')).toBe('not a PNG');
  });

  it('writes files and creates their folders', async () => {
    await mkdir(join(directory, 'existing'));
    await writeFiles(directory, { 'a/b/c.txt': 'text', 'existing/d.bin': Buffer.from([1, 2]) });
    expect(await readFile(join(directory, 'a/b/c.txt'), 'utf8')).toBe('text');
    expect([...(await readFile(join(directory, 'existing/d.bin')))]).toEqual([1, 2]);
  });
});

describe('readerOf', () => {
  it('reads the files it was given and fails for any other', () => {
    const read = readerOf(new Map([['a.png', Buffer.from([1])]]));
    expect([...read('a.png')]).toEqual([1]);
    expect(() => read('b.png')).toThrow('b.png: not read');
  });
});
