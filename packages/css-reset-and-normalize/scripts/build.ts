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
 * Replaces every `@import` of a package with the content of its stylesheet.
 *
 * The license comments of the imported stylesheets move to the start of the
 * result, after those of the source, because Lightning CSS keeps license
 * comments only there.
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
      const [licenses, content] = splitLicenseComments(
        await readFile(require.resolve(groups?.specifier ?? ''), 'utf8'),
      );
      return { statement, licenses, content };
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
