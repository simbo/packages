import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { compileString } from 'sass';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { build, inlinePackageImports } from './build.ts';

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
      expect(min.replace(/^(?:\/\*![^]*?\*\/\n)+/, '')).not.toContain('\n');
      expect(min.length).toBeLessThan(css.length);
    }
  });

  it('keeps the license comments of the package and of modern-normalize', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR });
    for (const file of ['reset-and-normalize.css', 'reset-and-normalize.min.css']) {
      const css = await readFile(join(outDir, 'css', file), 'utf8');
      expect(css).toMatch(/^\/\*! css-reset-and-normalize \|[^]*?\*\/\n\/\*! modern-normalize v\d/);
      expect(css).not.toContain('@import');
    }
    for (const name of ['button-reset', 'link-reset']) {
      await expect(readFile(join(outDir, 'css', `${name}.min.css`), 'utf8')).resolves.toMatch(
        new RegExp(String.raw`^/\*! css-reset-and-normalize/${name} \|`),
      );
    }
  });

  it('writes SCSS files with modern-normalize inlined that Sass compiles with @use', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR });
    const scss = await readFile(join(outDir, 'scss', 'reset-and-normalize.scss'), 'utf8');
    expect(scss).toContain('/*! modern-normalize v');
    expect(scss).toContain('The reset removes the default styles of the browsers');
    expect(scss).not.toContain("@import 'modern-normalize'");
    const { css } = compileString(NAMES.map(name => `@use 'scss/${name}';`).join('\n'), { loadPaths: [outDir] });
    expect(css).toContain('box-sizing: border-box');
    expect(css).toContain('appearance: none');
    expect(css).toContain('text-decoration: none');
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

describe('inlinePackageImports', () => {
  it('inlines package imports, moves their license comments to the start, and keeps relative imports', async () => {
    const filename = join(FIXTURES_DIR, 'imports', 'imports.css');
    const result = await inlinePackageImports(await readFile(filename, 'utf8'), filename);
    expect(result).toMatch(/^\/\*! fixture \| MIT License \*\/\n\n\/\*! modern-normalize v[^\n]*\*\/\n\n/);
    expect(result).toContain('box-sizing: border-box');
    expect(result).not.toContain("@import 'modern-normalize'");
    expect(result).toContain("@import './local.css';");
    expect(result.indexOf('box-sizing: border-box')).toBeLessThan(result.indexOf('color: red'));
  });

  it('rejects an import of a missing package', async () => {
    const filename = join(FIXTURES_DIR, 'imports', 'imports.css');
    await expect(inlinePackageImports("@import 'not-a-package';", filename)).rejects.toThrow(/not-a-package/);
  });
});
