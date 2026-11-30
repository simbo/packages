import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);

/**
 * Runs the CSpell CLI on a Markdown file with a configuration that imports the dictionaries.
 *
 * @param text - Content of the Markdown file.
 * @returns The exit code and the combined output.
 */
const spellcheck = async (text: string): Promise<{ code: number; output: string }> => {
  const directory = await mkdtemp(join(tmpdir(), 'cspell-dictionaries-'));
  try {
    const settings = { import: [resolve(import.meta.dirname, '../cspell-ext.json')] };
    await writeFile(join(directory, 'cspell.json'), JSON.stringify(settings));
    await writeFile(join(directory, 'README.md'), text);
    const result: unknown = await execFileAsync(
      process.execPath,
      [fileURLToPath(import.meta.resolve('cspell/bin')), '--config', 'cspell.json', '--no-progress', 'README.md'],
      { cwd: directory, encoding: 'utf8' },
    ).then(
      ({ stdout, stderr }) => ({ code: 0, stdout, stderr }),
      (error: unknown) => error,
    );
    const { code, stdout, stderr } = result as { code: number; stdout: string; stderr: string };
    return { code, output: stdout + stderr };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
};

// Spawns a real CSpell CLI process, which starts slowly under high system load.
describe('CSpell extension', { timeout: 30_000 }, () => {
  it('adds the names, terms, and abbreviations of its dictionaries', async () => {
    await expect(spellcheck('Sindre Sorhus left it unscanned in DTCG.\n')).resolves.toMatchObject({ code: 0 });
  });

  it('enables the bundled dictionaries for fonts and fullstack terms', async () => {
    await expect(spellcheck('Fira and Noto meet WCAG in CMYK.\n')).resolves.toMatchObject({ code: 0 });
  });

  it('still reports unknown words', async () => {
    const { code, output } = await spellcheck('Sindre Sorhus left it unscannned.\n');
    expect(code).toBe(1);
    expect(output).toContain('unscannned');
  });
});
