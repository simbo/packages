import { readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import process from 'node:process';

import { exportFileName } from '../../lib/exports.ts';
import { runAsScript } from '../../lib/script.ts';

import { BOT_EXPORTS, BOTS, BOTS_DIRECTORY, buildBots, MAX_LOGO_BYTES } from './build.ts';

describe('buildBots', () => {
  const read = (name: string): Buffer => Buffer.from(name);

  it('builds four files per bot from its exports', () => {
    const { files, problems } = buildBots(read);
    expect(problems).toEqual([]);
    expect(Object.keys(files).toSorted((a, b) => a.localeCompare(b))).toEqual([
      'simbo-actions-bot-large-round.png',
      'simbo-actions-bot-large.png',
      'simbo-actions-bot-round.png',
      'simbo-actions-bot.png',
      'simbo-bot-large-round.png',
      'simbo-bot-large.png',
      'simbo-bot-round.png',
      'simbo-bot.png',
    ]);
    expect(String(files['simbo-bot.png'])).toBe('simbo-bot-512.png');
    expect(String(files['simbo-actions-bot-large-round.png'])).toBe('simbo-actions-bot-round-1024.png');
  });

  it('finds a logo larger than a GitHub App accepts', () => {
    const large = Buffer.alloc(MAX_LOGO_BYTES + 1);
    const { problems } = buildBots(name => (name === 'simbo-bot-1024.png' ? large : read(name)));
    expect(problems).toEqual([
      `simbo-bot-large.png: ${MAX_LOGO_BYTES + 1} bytes, more than a GitHub App logo may have`,
    ]);
  });

  it('names the exports of each bot by its own prefix', () => {
    expect(BOT_EXPORTS.map(({ prefix }) => prefix)).toEqual([...BOTS]);
  });
});

describe('the files in bots/', () => {
  it('holds no file that no build makes', async () => {
    const made = Object.keys(buildBots(name => Buffer.from(name)).files);
    const found = (await readdir(BOTS_DIRECTORY, { recursive: true, withFileTypes: true }))
      .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
      .map(entry => relative(BOTS_DIRECTORY, join(entry.parentPath, entry.name)))
      .filter(path => !path.startsWith('source/'));
    expect(new Set(found)).toEqual(new Set(made));
  });
});

describe('build.ts as a script', () => {
  const writeFiles = vi.fn();
  let problems: string[] = [];

  beforeEach(() => {
    problems = [];
    vi.doMock('../../lib/exports.ts', async importOriginal => ({
      ...(await importOriginal<typeof import('../../lib/exports.ts')>()),
      cleanAndCheckExports: () => ({
        problems,
        files: new Map(
          BOT_EXPORTS.flatMap(({ prefix, required = [] }) => required.map(shape => exportFileName(prefix, shape))).map(
            name => [name, Buffer.from(name)],
          ),
        ),
      }),
      writeFiles,
    }));
  });

  afterEach(() => {
    vi.doUnmock('../../lib/exports.ts');
    vi.resetModules();
    vi.restoreAllMocks();
    writeFiles.mockReset();
    process.exitCode = undefined;
  });

  it('writes the files of the bots', async () => {
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(writeFiles).toHaveBeenCalledOnce();
    expect(process.exitCode).toBeUndefined();
  });

  it('reports problems of the exports and writes nothing', async () => {
    problems = ['simbo-bot-512.png: not square'];
    const error = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    await runAsScript(new URL('build.ts', import.meta.url), () => vi.resetModules());
    expect(error).toHaveBeenCalledWith('simbo-bot-512.png: not square\n');
    expect(writeFiles).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
