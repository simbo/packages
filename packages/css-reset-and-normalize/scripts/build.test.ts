import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { compileString } from 'sass';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { build } from './build.ts';

const PACKAGE_DIR = resolve(import.meta.dirname, '..');
const SOURCE_DIR = join(PACKAGE_DIR, 'src');
const FIXTURES_DIR = join(PACKAGE_DIR, 'tests', 'fixtures');
const NAMES = ['button-reset', 'link-reset', 'reset-and-normalize'];

let outDir: string;

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'css-reset-and-normalize-'));
});

afterEach(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe('build', () => {
  it('writes CSS, minified CSS, and SCSS files for every source', async () => {
    await expect(build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR })).resolves.toEqual(NAMES);
    expect((await readdir(join(outDir, 'css'))).toSorted((a, b) => a.localeCompare(b))).toEqual(
      NAMES.flatMap(name => [`${name}.css`, `${name}.min.css`]),
    );
    expect((await readdir(join(outDir, 'scss'))).toSorted((a, b) => a.localeCompare(b))).toEqual(
      NAMES.map(name => `${name}.scss`),
    );
  });

  it('minifies the minified files', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR });
    for (const name of NAMES) {
      const css = await readFile(join(outDir, 'css', `${name}.css`), 'utf8');
      const min = await readFile(join(outDir, 'css', `${name}.min.css`), 'utf8');
      expect(min).not.toContain('\n');
      expect(min.length).toBeLessThan(css.length);
    }
  });

  it('copies the sources as SCSS files that Sass compiles with @use', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR });
    for (const name of NAMES) {
      const source = await readFile(join(SOURCE_DIR, `${name}.css`), 'utf8');
      expect(await readFile(join(outDir, 'scss', `${name}.scss`), 'utf8')).toBe(source);
    }
    const { css } = compileString(NAMES.map(name => `@use 'scss/${name}';`).join('\n'), { loadPaths: [outDir] });
    expect(css).toContain('box-sizing: border-box');
    expect(css).toContain('user-select: none');
  });

  it('transforms the CSS for the targets of the Browserslist configuration', async () => {
    await build({
      sourceDir: join(FIXTURES_DIR, 'sources'),
      outDir,
      browserslistDir: join(FIXTURES_DIR, 'browserslist'),
    });
    await expect(readFile(join(outDir, 'css', 'prefixes.min.css'), 'utf8')).resolves.toBe(
      'a{-webkit-user-select:none;user-select:none}',
    );
  });

  it('replaces previous output', async () => {
    await build({ sourceDir: join(FIXTURES_DIR, 'sources'), outDir, browserslistDir: PACKAGE_DIR });
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR });
    expect(await readdir(join(outDir, 'scss'))).not.toContain('prefixes.scss');
  });
});
