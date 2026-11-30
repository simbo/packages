/**
 * Builds the published stylesheets from the plain CSS sources in `src/`.
 *
 * Run from the package directory: `node scripts/build.ts` writes
 * `css/<name>.css`, `css/<name>.min.css` and `scss/<name>.scss` for every
 * source. An `@import` of a package, such as `@import 'modern-normalize';`, is
 * replaced with the stylesheet that the package resolves to. Lightning CSS
 * transforms the CSS for the targets of the package's Browserslist
 * configuration; the SCSS files contain the sources with their imports
 * inlined, as SCSS is a superset of CSS. The placeholder `{{version}}`, which
 * every source must contain, is replaced with the version of the package.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, join, resolve } from 'node:path';
import process from 'node:process';

import browserslist from 'browserslist';
import { browserslistToTargets, transform } from 'lightningcss';

/**
 * The placeholder for the package version in the sources.
 */
const VERSION_PLACEHOLDER = '{{version}}';

/**
 * Matches an `@import` of a package on its own line, not of a relative path or URL.
 */
const PACKAGE_IMPORT = /^@import ['"](?<specifier>[^'"./][^'":]*)['"];$/gm;

/**
 * Options for {@link build}.
 */
export interface BuildOptions {
  /**
   * The directory with the `.css` sources.
   */
  sourceDir: string;

  /**
   * The directory to write `css/` and `scss/` into; existing output is removed.
   */
  outDir: string;

  /**
   * The directory whose Browserslist configuration selects the targets.
   */
  browserslistDir: string;

  /**
   * The version that replaces the placeholder `{{version}}` in every source.
   */
  version: string;
}

/**
 * Matches the license comments, which start with `/*!`, at the start of a stylesheet.
 */
const LEADING_LICENSE_COMMENTS = /^(?:\s*\/\*![\s\S]*?\*\/)+/;

/**
 * Splits the license comments at the start of a stylesheet from the rest.
 *
 * @param code - The stylesheet.
 * @returns The license comments, possibly empty, and the rest of the stylesheet.
 */
function splitLicenseComments(code: string): [licenses: string, rest: string] {
  const licenses = LEADING_LICENSE_COMMENTS.exec(code)?.[0] ?? '';
  return [licenses.trim(), code.slice(licenses.length).trim()];
}

/**
 * The characters that open and close a nested part of a selector.
 */
const OPENING_BRACKETS = new Set(['(', '[']);
const CLOSING_BRACKETS = new Set([')', ']']);

/**
 * The characters that start and end a string in a selector.
 */
const QUOTES = new Set(['"', "'"]);

/**
 * Splits a selector list at its top-level commas.
 *
 * @param selectors - The selector list.
 * @returns The trimmed selectors.
 */
function splitSelectorList(selectors: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let index = 0; index < selectors.length; index += 1) {
    const char = selectors.charAt(index);
    if (quote !== '') {
      if (char === quote) quote = '';
    } else if (QUOTES.has(char)) {
      quote = char;
    } else if (OPENING_BRACKETS.has(char)) {
      depth += 1;
    } else if (CLOSING_BRACKETS.has(char)) {
      depth -= 1;
    } else if (char === ',' && depth === 0) {
      result.push(selectors.slice(start, index).trim());
      start = index + 1;
    }
  }
  result.push(selectors.slice(start).trim());
  return result;
}

/**
 * Wraps a selector list in `:where()`, so that it has zero specificity.
 *
 * Pseudo-elements are not allowed inside `:where()` and stay outside of it; a
 * selector of a pseudo-element alone stays as it is.
 *
 * @param selectors - The selector list.
 * @returns The wrapped selector list.
 */
function wrapSelectorList(selectors: string): string {
  const plain: string[] = [];
  const withPseudoElement: string[] = [];
  for (const selector of splitSelectorList(selectors)) {
    const pseudoElement = selector.indexOf('::');
    if (pseudoElement === -1) plain.push(selector);
    else if (pseudoElement === 0) withPseudoElement.push(selector);
    else withPseudoElement.push(`:where(${selector.slice(0, pseudoElement)})${selector.slice(pseudoElement)}`);
  }
  return [...(plain.length > 0 ? [`:where(${plain.join(', ')})`] : []), ...withPseudoElement].join(',\n');
}

/**
 * Wraps the selectors of every style rule of a stylesheet in `:where()`, so
 * that all its rules have zero specificity.
 *
 * Lightning CSS locates the rules; the selectors are replaced in the text, so
 * the comments and the formatting of the stylesheet stay.
 *
 * @param code - The stylesheet.
 * @param filename - The path of the stylesheet, for error messages.
 * @returns The stylesheet with wrapped selectors.
 * @throws {Error} If Lightning CSS cannot parse the stylesheet.
 */
export function wrapSelectorsInWhere(code: string, filename: string): string {
  const lineStarts = [0, ...[...code.matchAll(/\n/g)].map(({ index }) => index + 1)];
  const starts: number[] = [];
  transform({
    filename,
    code: Buffer.from(code),
    visitor: {
      Rule: {
        style({ value: { loc } }) {
          starts.push((lineStarts[loc.line] ?? 0) + loc.column - 1);
        },
      },
    },
  });
  return starts
    .toSorted((a, b) => b - a)
    .reduce((result, start) => {
      const end = result.indexOf('{', start);
      const selectors = result.slice(start, end);
      const trailing = /\s*$/.exec(selectors)?.[0] ?? '';
      return `${result.slice(0, start)}${wrapSelectorList(selectors)}${trailing}${result.slice(end)}`;
    }, code);
}

/**
 * Replaces every `@import` of a package with the content of its stylesheet.
 *
 * The selectors of the imported stylesheets are wrapped in `:where()`, so they
 * have zero specificity like the rules of the sources. Their license comments
 * move to the start of the result, after those of the source, because
 * Lightning CSS keeps license comments only there.
 *
 * @param code - The CSS source.
 * @param filename - The path of the source, from which packages are resolved.
 * @returns The source with the imports inlined.
 * @throws {Error} If a package cannot be resolved or read.
 */
export async function inlinePackageImports(code: string, filename: string): Promise<string> {
  const require = createRequire(filename);
  const imports = await Promise.all(
    [...code.matchAll(PACKAGE_IMPORT)].map(async ({ 0: statement, groups }) => {
      const path = require.resolve(groups?.specifier ?? '');
      const [licenses, content] = splitLicenseComments(await readFile(path, 'utf8'));
      return { statement, licenses, content: wrapSelectorsInWhere(content, path) };
    }),
  );
  const [sourceLicenses, rest] = splitLicenseComments(code);
  const body = imports.reduce((result, { statement, content }) => result.replace(statement, () => content), rest);
  return `${[sourceLicenses, ...imports.map(({ licenses }) => licenses), body].filter(Boolean).join('\n\n')}\n`;
}

/**
 * Builds the CSS, minified CSS and SCSS files of every source.
 *
 * @param options - The source, output and Browserslist directories.
 * @param options.sourceDir - The directory with the `.css` sources.
 * @param options.outDir - The directory to write `css/` and `scss/` into.
 * @param options.browserslistDir - The directory whose Browserslist configuration selects the targets.
 * @param options.version - The version that replaces the placeholder `{{version}}` in every source.
 * @returns The names of the built sources without extension, sorted.
 * @throws {Error} If the version is empty, a source lacks the placeholder, or a source cannot be read or transformed.
 */
export async function build({ sourceDir, outDir, browserslistDir, version }: BuildOptions): Promise<string[]> {
  if (version.trim() === '') throw new Error('The version must not be empty.');
  const targets = browserslistToTargets(browserslist(undefined, { path: browserslistDir }));
  const names = (await readdir(sourceDir))
    .filter(file => file.endsWith('.css'))
    .map(file => basename(file, '.css'))
    .toSorted((a, b) => a.localeCompare(b));
  const cssDir = join(outDir, 'css');
  const scssDir = join(outDir, 'scss');
  await Promise.all([rm(cssDir, { recursive: true, force: true }), rm(scssDir, { recursive: true, force: true })]);
  await Promise.all([mkdir(cssDir, { recursive: true }), mkdir(scssDir, { recursive: true })]);
  await Promise.all(
    names.map(async name => {
      const filename = join(sourceDir, `${name}.css`);
      const text = await readFile(filename, 'utf8');
      if (!text.includes(VERSION_PLACEHOLDER)) {
        throw new Error(`${filename} has no ${VERSION_PLACEHOLDER} placeholder.`);
      }
      const source = await inlinePackageImports(
        text.replaceAll(VERSION_PLACEHOLDER, () => version),
        filename,
      );
      const code = Buffer.from(source);
      const [css, min] = [false, true].map(minify => transform({ filename, code, minify, targets }).code);
      await Promise.all([
        writeFile(join(cssDir, `${name}.css`), css),
        writeFile(join(cssDir, `${name}.min.css`), min),
        writeFile(join(scssDir, `${name}.scss`), source),
      ]);
    }),
  );
  return names;
}

if (import.meta.main) {
  const packageDir = resolve(import.meta.dirname, '..');
  const { version } = JSON.parse(await readFile(join(packageDir, 'package.json'), 'utf8')) as { version: string };
  await build({ sourceDir: join(packageDir, 'src'), outDir: packageDir, browserslistDir: packageDir, version });
  process.stdout.write('✅ Built css/ and scss/.\n');
}
