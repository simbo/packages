import { chmod, mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import process from 'node:process';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ConfigError } from './config-error.js';
import { loadYamlConfig } from './load-yaml-config.js';

const schema = z.object({
  name: z.string().default('default'),
  tags: z.array(z.string()).default([]),
});

const SEARCH_PLACES = ['tool.config.yml', 'tool.config.yaml'];

/**
 * Returns the configuration error that a promise rejects with.
 *
 * @param promise - The promise to settle.
 * @returns The configuration error.
 */
async function rejection(promise: Promise<unknown>): Promise<ConfigError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigError);
    return error as ConfigError;
  }
  throw new Error('Expected a rejection.');
}

describe('loadYamlConfig()', () => {
  let root: string;

  /**
   * Writes a file in the temporary directory, creating its directories.
   *
   * @param path - The path relative to the temporary directory.
   * @param content - The content of the file.
   */
  async function write(path: string, content: string): Promise<void> {
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  }

  beforeEach(async () => {
    const directory = await mkdtemp(join(tmpdir(), 'yaml-config-'));
    root = await realpath(directory);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('returns undefined without a configuration file', async () => {
    await expect(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES })).resolves.toBeUndefined();
  });

  it('returns undefined without search places', async () => {
    await write('tool.config.yml', 'name: found\n');

    await expect(loadYamlConfig({ schema, cwd: root })).resolves.toBeUndefined();
  });

  it('finds a configuration in the directory', async () => {
    await write('tool.config.yml', 'name: found\ntags:\n  - a\n  - b\n');

    await expect(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES })).resolves.toEqual({
      config: { name: 'found', tags: ['a', 'b'] },
      path: './tool.config.yml',
    });
  });

  it('finds a configuration with the .yaml extension', async () => {
    await write('tool.config.yaml', 'name: found\n');

    await expect(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES })).resolves.toEqual({
      config: { name: 'found', tags: [] },
      path: './tool.config.yaml',
    });
  });

  it('loads the first search place that exists', async () => {
    await write('tool.config.yml', 'name: first\n');
    await write('tool.config.yaml', 'name: second\n');

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

    expect(result).toEqual({ config: { name: 'first', tags: [] }, path: './tool.config.yml' });
  });

  it('skips directories in the search places', async () => {
    await write('tool.config.yml/file.txt', '');
    await write('tool.config.yaml', 'name: second\n');

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

    expect(result?.path).toBe('./tool.config.yaml');
  });

  it('accepts absolute search places', async () => {
    await write('config/tool.yml', 'name: absolute\n');

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: [join(root, 'config/tool.yml')] });

    expect(result).toEqual({ config: { name: 'absolute', tags: [] }, path: './config/tool.yml' });
  });

  it('loads a given file relative to the directory instead of searching', async () => {
    await write('tool.config.yml', 'name: searched\n');
    await write('config/tool.YML', 'name: given\n');

    const result = await loadYamlConfig({ schema, cwd: root, file: 'config/tool.YML', searchPlaces: SEARCH_PLACES });

    expect(result).toEqual({ config: { name: 'given', tags: [] }, path: './config/tool.YML' });
  });

  it('loads a given file with an absolute path', async () => {
    await write('config/tool.yaml', 'name: given\n');

    const result = await loadYamlConfig({ schema, cwd: root, file: join(root, 'config/tool.yaml') });

    expect(result?.path).toBe('./config/tool.yaml');
  });

  it('fails for a given file that is not YAML', async () => {
    await write('config/tool.json', '{}');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, file: 'config/tool.json' }));

    expect(error.message).toBe('The config file must be a YAML file (.yml or .yaml): config/tool.json');
    expect(error.path).toBe('./config/tool.json');
    expect(error.cause).toBeUndefined();
  });

  it('fails for a given file that does not exist', async () => {
    const error = await rejection(loadYamlConfig({ schema, cwd: root, file: 'missing.yml' }));

    expect(error.message).toBe('The config file was not found: missing.yml');
    expect(error.path).toBe('./missing.yml');
    expect(error.cause).toBeUndefined();
  });

  it('fails for a given file that is a directory', async () => {
    await write('config.yml/file.txt', '');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, file: 'config.yml' }));

    expect(error.message).toBe('The config file was not found: config.yml');
  });

  it.each([
    ['an empty file', ''],
    ['only blank lines', '\n  \n\n'],
    ['only comments', '# name: commented\n  # tags: []\n'],
    ['only a document start marker', '---\n'],
    ['document markers and comments', '---\n# nothing\n...\n'],
  ])('validates a file with %s as an empty object', async (_, content) => {
    await write('tool.config.yml', content);

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

    expect(result).toEqual({ config: { name: 'default', tags: [] }, path: './tool.config.yml' });
  });

  it('reads Windows line endings', async () => {
    await write('tool.config.yml', '# comment\r\nname: windows\r\ntags:\r\n  - a\r\n');

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

    expect(result?.config).toEqual({ name: 'windows', tags: ['a'] });
  });

  it('reads a file with a byte order mark', async () => {
    await write('tool.config.yml', '\u{FEFF}name: bom\n');

    const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

    expect(result?.config).toEqual({ name: 'bom', tags: [] });
  });

  it('resolves merge keys', async () => {
    await write('tool.config.yml', 'base: &base\n  name: merged\ntool:\n  <<: *base\n  tags:\n    - a\n');

    const result = await loadYamlConfig({
      schema: z.object({ tool: schema }),
      cwd: root,
      searchPlaces: SEARCH_PLACES,
    });

    expect(result?.config).toEqual({ tool: { name: 'merged', tags: ['a'] } });
  });

  it('does not emit parser warnings', async () => {
    const emitWarning = vi.spyOn(process, 'emitWarning').mockImplementation(() => {});
    await write('tool.config.yml', 'name: !custom tagged\n');

    try {
      const result = await loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES });

      expect(result?.config).toEqual({ name: 'tagged', tags: [] });
      expect(emitWarning).not.toHaveBeenCalled();
    } finally {
      emitWarning.mockRestore();
    }
  });

  it.skipIf(process.platform === 'win32' || process.getuid?.() === 0)(
    'fails for a file that cannot be read with the read error as cause',
    async () => {
      await write('tool.config.yml', 'name: secret\n');
      await chmod(join(root, 'tool.config.yml'), 0o000);

      const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

      expect(error.message).toBe('Failed to read the config file: ./tool.config.yml');
      expect(error.path).toBe('./tool.config.yml');
      expect(error.cause).toHaveProperty('code', 'EACCES');
    },
  );

  it('fails for invalid YAML with the parse error as cause', async () => {
    await write('tool.config.yml', 'name: [unclosed\n');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

    expect(error.message).toBe('Failed to parse the config file: ./tool.config.yml');
    expect(error.path).toBe('./tool.config.yml');
    expect(error.cause).toHaveProperty('name', 'YAMLParseError');
    expect(error.cause).toHaveProperty('linePos');
  });

  it('fails for duplicate keys', async () => {
    await write('tool.config.yml', 'name: one\nname: two\n');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

    expect(error.cause).toHaveProperty('name', 'YAMLParseError');
  });

  it('fails for several documents', async () => {
    await write('tool.config.yml', 'name: one\n---\nname: two\n');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

    expect(error.message).toBe('Failed to parse the config file: ./tool.config.yml');
    expect(error.cause).toBeInstanceOf(Error);
  });

  it('fails for an invalid configuration with the validation error as cause', async () => {
    await write('tool.config.yml', 'name: 42\n');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

    expect(error.message).toBe('Failed to parse the config file: ./tool.config.yml');
    expect(error.path).toBe('./tool.config.yml');
    expect(error.cause).toHaveProperty('name', 'ZodValidationError');
  });

  it('fails for a document that is not an object', async () => {
    await write('tool.config.yml', '- a\n- b\n');

    const error = await rejection(loadYamlConfig({ schema, cwd: root, searchPlaces: SEARCH_PLACES }));

    expect(error.cause).toHaveProperty('name', 'ZodValidationError');
  });

  it('searches the current working directory by default', async () => {
    const previous = process.cwd();
    await write('tool.config.yml', 'name: cwd\n');
    process.chdir(root);

    try {
      const result = await loadYamlConfig({ schema, searchPlaces: SEARCH_PLACES });

      expect(result).toEqual({ config: { name: 'cwd', tags: [] }, path: './tool.config.yml' });
    } finally {
      process.chdir(previous);
    }
  });
});
