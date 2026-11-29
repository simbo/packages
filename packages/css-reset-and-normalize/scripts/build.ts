/**
 * Builds the published stylesheets from the plain CSS sources in `src/`.
 *
 * Run from the package directory: `node scripts/build.ts` writes
 * `css/<name>.css`, `css/<name>.min.css` and `scss/<name>.scss` for every
 * source. Lightning CSS transforms the CSS for the targets of the package's
 * Browserslist configuration; the SCSS files are copies of the sources, as
 * SCSS is a superset of CSS.
 */
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import process from 'node:process';

import browserslist from 'browserslist';
import { browserslistToTargets, transform } from 'lightningcss';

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
}

/**
 * Builds the CSS, minified CSS and SCSS files of every source.
 *
 * @param options - The source, output and Browserslist directories.
 * @param options.sourceDir - The directory with the `.css` sources.
 * @param options.outDir - The directory to write `css/` and `scss/` into.
 * @param options.browserslistDir - The directory whose Browserslist configuration selects the targets.
 * @returns The names of the built sources without extension, sorted.
 * @throws {Error} If a source cannot be read or transformed.
 */
export async function build({ sourceDir, outDir, browserslistDir }: BuildOptions): Promise<string[]> {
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
      const code = await readFile(filename);
      const [css, min] = [false, true].map(minify => transform({ filename, code, minify, targets }).code);
      await Promise.all([
        writeFile(join(cssDir, `${name}.css`), css),
        writeFile(join(cssDir, `${name}.min.css`), min),
        copyFile(filename, join(scssDir, `${name}.scss`)),
      ]);
    }),
  );
  return names;
}

if (import.meta.main) {
  const packageDir = resolve(import.meta.dirname, '..');
  await build({ sourceDir: join(packageDir, 'src'), outDir: packageDir, browserslistDir: packageDir });
  process.stdout.write('✅ Built css/ and scss/.\n');
}
