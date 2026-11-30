import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { transform } from 'lightningcss';
import { compileString } from 'sass';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { build, inlinePackageImports, wrapSelectorsInWhere } from './build.ts';

const PACKAGE_DIR = resolve(import.meta.dirname, '..');
const SOURCE_DIR = join(PACKAGE_DIR, 'src');
const FIXTURES_DIR = join(PACKAGE_DIR, 'tests', 'fixtures');
const VERSION = '1.2.3';
const NAMES = ['button-reset', 'link-reset', 'reset-and-normalize'];

/**
 * Collects the selectors of all style rules of a stylesheet that do not start
 * with `:where()` or a pseudo-element.
 *
 * @param css - The stylesheet.
 * @returns The first components of the selectors with specificity.
 */
function findSelectorsWithSpecificity(css: string): unknown[] {
  const found: unknown[] = [];
  transform({
    filename: 'test.css',
    code: Buffer.from(css),
    visitor: {
      Rule: {
        style({ value: { selectors } }) {
          for (const [first] of selectors) {
            const zero = first.type === 'pseudo-element' || (first.type === 'pseudo-class' && first.kind === 'where');
            if (!zero) found.push(first);
          }
        },
      },
    },
  });
  return found;
}

let outDir: string;

beforeEach(async () => {
  outDir = await mkdtemp(join(tmpdir(), 'css-reset-and-normalize-'));
});

afterEach(async () => {
  await rm(outDir, { recursive: true, force: true });
});

describe('build', () => {
  it('writes CSS, minified CSS, and SCSS files for every source', async () => {
    await expect(
      build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION }),
    ).resolves.toEqual(NAMES);
    expect((await readdir(join(outDir, 'css'))).toSorted((a, b) => a.localeCompare(b))).toEqual(
      NAMES.flatMap(name => [`${name}.css`, `${name}.min.css`]),
    );
    expect((await readdir(join(outDir, 'scss'))).toSorted((a, b) => a.localeCompare(b))).toEqual(
      NAMES.map(name => `${name}.scss`),
    );
  });

  it('minifies the minified files', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    for (const name of NAMES) {
      const css = await readFile(join(outDir, 'css', `${name}.css`), 'utf8');
      const min = await readFile(join(outDir, 'css', `${name}.min.css`), 'utf8');
      expect(min.replace(/^(?:\/\*![^]*?\*\/\n)+/, '')).not.toContain('\n');
      expect(min.length).toBeLessThan(css.length);
    }
  });

  it('keeps the license comments of the package and of modern-normalize', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    for (const file of ['reset-and-normalize.css', 'reset-and-normalize.min.css']) {
      const css = await readFile(join(outDir, 'css', file), 'utf8');
      expect(css).toMatch(/^\/\*! css-reset-and-normalize v1\.2\.3 \|[^]*?\*\/\n\/\*! modern-normalize v\d/);
      expect(css).not.toContain('@import');
    }
    for (const name of ['button-reset', 'link-reset']) {
      await expect(readFile(join(outDir, 'css', `${name}.min.css`), 'utf8')).resolves.toMatch(
        new RegExp(String.raw`^/\*! css-reset-and-normalize/${name} v1\.2\.3 \|`),
      );
    }
  });

  it('writes SCSS files with modern-normalize inlined that Sass compiles with @use', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    const scss = await readFile(join(outDir, 'scss', 'reset-and-normalize.scss'), 'utf8');
    expect(scss).toContain('/*! modern-normalize v');
    expect(scss).toContain('The reset removes the default styles of the browsers');
    expect(scss).not.toContain("@import 'modern-normalize'");
    const { css } = compileString(NAMES.map(name => `@use 'scss/${name}';`).join('\n'), { loadPaths: [outDir] });
    expect(css).toContain('box-sizing: border-box');
    expect(css).toContain('appearance: none');
    expect(css).toContain('text-decoration: none');
  });

  it('gives every rule zero specificity except the one for the hidden attribute', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    for (const name of NAMES) {
      const css = await readFile(join(outDir, 'css', `${name}.css`), 'utf8');
      const expected = name === 'reset-and-normalize' ? [{ type: 'attribute', name: 'hidden' }] : [];
      expect(findSelectorsWithSpecificity(css)).toMatchObject(expected);
    }
  });

  it('transforms the CSS for the targets of the Browserslist configuration', async () => {
    await build({
      sourceDir: join(FIXTURES_DIR, 'sources'),
      outDir,
      browserslistDir: join(FIXTURES_DIR, 'browserslist'),
      version: VERSION,
    });
    await expect(readFile(join(outDir, 'css', 'prefixes.min.css'), 'utf8')).resolves.toBe(
      '/*! fixture v1.2.3 */\na{-webkit-user-select:none;user-select:none}',
    );
  });

  it('writes the version into the license comment of every file', async () => {
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    for (const name of NAMES) {
      for (const file of [`css/${name}.css`, `css/${name}.min.css`, `scss/${name}.scss`]) {
        const content = await readFile(join(outDir, file), 'utf8');
        expect(content).toMatch(/^\/\*! css-reset-and-normalize(?:\/[\w-]+)? v1\.2\.3 \|/);
        expect(content).not.toContain('{{version}}');
      }
    }
  });

  it('rejects an empty version and a source without the version placeholder', async () => {
    await expect(build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: ' ' })).rejects.toThrow(
      'The version must not be empty.',
    );
    await expect(
      build({ sourceDir: join(FIXTURES_DIR, 'imports'), outDir, browserslistDir: PACKAGE_DIR, version: VERSION }),
    ).rejects.toThrow(/imports\.css has no \{\{version\}\} placeholder/);
  });

  it('replaces previous output', async () => {
    await build({ sourceDir: join(FIXTURES_DIR, 'sources'), outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    await build({ sourceDir: SOURCE_DIR, outDir, browserslistDir: PACKAGE_DIR, version: VERSION });
    expect(await readdir(join(outDir, 'scss'))).not.toContain('prefixes.scss');
  });
});

describe('wrapSelectorsInWhere', () => {
  it('wraps selector lists in :where() and keeps pseudo-elements outside of it', () => {
    expect(
      wrapSelectorsInWhere(
        "*,\n::before {\n  a: b;\n}\n\nbutton,\n[type='a'] {\n  a: b;\n}\n\nbutton::-moz-focus-inner {\n  a: b;\n}\n",
        'test.css',
      ),
    ).toBe(
      ":where(*),\n::before {\n  a: b;\n}\n\n:where(button, [type='a']) {\n  a: b;\n}\n\n:where(button)::-moz-focus-inner {\n  a: b;\n}\n",
    );
  });

  it('keeps comments, commas inside of selectors, and wraps nested rules', () => {
    expect(
      wrapSelectorsInWhere(
        '/* a, b { } */\n:is(a, b) {\n  c: d;\n}\n\n@media print {\n  [title="x, y"] {\n    c: d;\n  }\n}\n',
        'test.css',
      ),
    ).toBe(
      '/* a, b { } */\n:where(:is(a, b)) {\n  c: d;\n}\n\n@media print {\n  :where([title="x, y"]) {\n    c: d;\n  }\n}\n',
    );
  });

  it('rejects a stylesheet that Lightning CSS cannot parse', () => {
    expect(() => wrapSelectorsInWhere('a[ {\n  b: c;\n}\n', 'broken.css')).toThrow();
  });
});

describe('inlinePackageImports', () => {
  it('inlines package imports, moves their license comments to the start, and keeps relative imports', async () => {
    const filename = join(FIXTURES_DIR, 'imports', 'imports.css');
    const result = await inlinePackageImports(await readFile(filename, 'utf8'), filename);
    expect(result).toMatch(/^\/\*! fixture \| MIT License \*\/\n\n\/\*! modern-normalize v[^\n]*\*\/\n\n/);
    expect(result).toContain('box-sizing: border-box');
    expect(result).toContain(':where(html) {');
    expect(result).not.toContain("@import 'modern-normalize'");
    expect(result).toContain("@import './local.css';");
    expect(result.indexOf('box-sizing: border-box')).toBeLessThan(result.indexOf('color: red'));
  });

  it('rejects an import of a missing package', async () => {
    const filename = join(FIXTURES_DIR, 'imports', 'imports.css');
    await expect(inlinePackageImports("@import 'not-a-package';", filename)).rejects.toThrow(/not-a-package/);
  });
});
