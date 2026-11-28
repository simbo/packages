// Packs the brand kit into dist/, the content of the npm package: the avatar, artwork, bot, and graphics files, the design tokens, the brand guide with its decisions, figures, and the exploration of the artwork, the license, the usage policy, the changelog, the README, and the manifest; the package is published from dist/. Links fit the package; relative links that leave it, and the links of the design tokens, point to the release tag on GitHub.
// Usage: node src/kit/pack.ts; prints the path of the packed folder.

import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix, relative, sep } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { isFile } from '@simbo/accessible';

/**
 * The repository on GitHub.
 */
export const REPOSITORY = 'https://github.com/simbo/packages';

/**
 * The folder of the brand in the repository.
 */
export const WORKSPACE = 'packages/brand';

/**
 * Single files of the package, as source in the workspace and path in the package.
 */
export const PACKAGE_FILES: readonly (readonly [string, string])[] = [
  ['kit/README.md', 'README.md'],
  ['LICENSE.md', 'LICENSE.md'],
  ['BRAND-USAGE.md', 'BRAND-USAGE.md'],
  // The changelog exists from the first release on.
  ['CHANGELOG.md', 'CHANGELOG.md'],
];

/**
 * Folders of the package, with the subfolders and files they leave out.
 */
export const PACKAGE_FOLDERS: readonly (readonly [string, readonly string[]])[] = [
  ['avatar', ['source', 'web/manifest.json']],
  ['artwork', ['source']],
  ['bots', ['source']],
  ['tokens', []],
  ['graphics', ['source']],
  ['docs', []],
];

/**
 * Fields of the manifest of the workspace that the manifest of the package keeps.
 */
export const MANIFEST_FIELDS: readonly string[] = [
  'name',
  'description',
  'version',
  'keywords',
  'author',
  'license',
  'homepage',
  'repository',
  'bugs',
  'engines',
  'type',
  'exports',
];

/**
 * Derives the manifest of the package from the manifest of the workspace.
 * The package is published from `dist/`, so the exports lose their `./dist/` prefix. The files name every folder
 * and file of the package, so no ignore file of the repository, such as the root `.gitignore` with `/docs`, drops
 * one of them from the tarball.
 *
 * @param workspace - The manifest of the workspace.
 * @returns The manifest of the package.
 */
export function packageManifest(workspace: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const manifest = Object.fromEntries(
    MANIFEST_FIELDS.filter(field => workspace[field] !== undefined).map(field => [field, workspace[field]]),
  );
  const exports = workspace.exports as Record<string, string> | undefined;
  if (exports) {
    manifest.exports = Object.fromEntries(
      Object.entries(exports).map(([key, value]) => [key, value.replace(/^\.\/dist\//, './')]),
    );
  }
  manifest.files = [...PACKAGE_FOLDERS.map(([folder]) => folder), ...PACKAGE_FILES.map(([, target]) => target)];
  return manifest;
}

/**
 * Fenced code blocks and inline code spans of Markdown, which packing leaves as they are.
 */
const CODE = /^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[`~]*[ \t]*$|(`+)[^`][\s\S]*?(?<!`)\2(?!`)/gm;

/**
 * A link destination in angle brackets, such as `](<path>)`, or a plain one, such as `](path#hash)`.
 */
const LINK = /\]\((<[^>\n]+>|[^)\s#<][^)\s]*)\)/g;

/**
 * Fits a link destination to the place of its text in the package.
 *
 * @param destination - The destination of the link, with its hash.
 * @param source - The path of the file in the workspace.
 * @param at - The path of the file in the package.
 * @param tag - The release tag.
 * @param inPackage - Returns the path in the package of a path in the workspace, if the package holds it.
 * @returns The fitted destination; an external link or a hash alone stays as it is.
 */
function fitDestination(
  destination: string,
  source: string,
  at: string,
  tag: string,
  inPackage: (path: string) => string | undefined,
): string {
  const split = destination.indexOf('#');
  const target = split === -1 ? destination : destination.slice(0, split);
  const hash = split === -1 ? '' : destination.slice(split);
  if (target === '' || /^[a-z]+:/i.test(target)) return destination;
  const folder = target.endsWith('/');
  const path = posix.normalize(posix.join(posix.dirname(source), target)).replace(/\/$/, '');
  const packed = inPackage(path);
  if (packed !== undefined) return `${posix.relative(posix.dirname(at), packed)}${folder ? '/' : ''}${hash}`;
  const inWorkspace = path === '.' ? WORKSPACE : `${WORKSPACE}/${path}`;
  return `${REPOSITORY}/${folder ? 'tree' : 'blob'}/${tag}/${inWorkspace}${hash}`;
}

/**
 * Points the links of a text to the workspace on the default branch to the release tag.
 *
 * @param text - The text, such as the JSON of the design tokens.
 * @param tag - The release tag.
 * @returns The text with the links pinned to the tag.
 */
export function pinLinks(text: string, tag: string): string {
  return ['tree', 'blob'].reduce(
    (pinned, kind) =>
      pinned.replaceAll(`${REPOSITORY}/${kind}/main/${WORKSPACE}`, () => `${REPOSITORY}/${kind}/${tag}/${WORKSPACE}`),
    text,
  );
}

/**
 * A link destination or image source in an HTML attribute, such as `src="path"` or `href="path"`.
 */
const HTML_LINK = /\b(href|src)="([^"\s]+)"/g;

/**
 * Removes comments and fits the links of a text to its place in the package, also those in HTML attributes.
 * Relative links resolve from the file in the repository, so they also work on GitHub. A link to a file in the
 * package becomes relative to the file in the package; any other relative link points to the release tag. Code
 * blocks and code spans stay as they are.
 *
 * @param markdown - The Markdown text.
 * @param source - The path of the file in the workspace.
 * @param at - The path of the file in the package.
 * @param tag - The release tag.
 * @param inPackage - Returns the path in the package of a path in the workspace, if the package holds it.
 * @returns The rewritten text.
 */
export function rewriteLinks(
  markdown: string,
  source: string,
  at: string,
  tag: string,
  inPackage: (path: string) => string | undefined,
): string {
  const fit = (destination: string): string => fitDestination(destination, source, at, tag, inPackage);
  const rewrite = (prose: string): string => {
    // Repeated until no comment is left, so none can form from the rest of another.
    let text = prose;
    let previous: string;
    do {
      previous = text;
      text = text.replaceAll(/<!--[\s\S]*?-->\n*/g, '');
    } while (text !== previous);
    return text
      .replaceAll(LINK, (_match, link: string) =>
        link.startsWith('<') ? `](<${fit(link.slice(1, -1))}>)` : `](${fit(link)})`,
      )
      .replaceAll(HTML_LINK, (_match, attribute: string, link: string) => `${attribute}="${fit(link)}"`);
  };
  let rewritten = '';
  let end = 0;
  for (const code of markdown.matchAll(CODE)) {
    rewritten += rewrite(markdown.slice(end, code.index)) + code[0];
    end = code.index + code[0].length;
  }
  return rewritten + rewrite(markdown.slice(end));
}

/**
 * Packs the brand kit, the content of the npm package.
 *
 * @param root - The root of the workspace.
 * @param out - The folder to pack into, emptied first.
 * @returns The path of the packed folder, relative to the root.
 */
export async function pack(root: string, out = join(root, 'dist')): Promise<string> {
  const workspace = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as Record<string, unknown>;
  const tag = `${String(workspace.name)}/v${String(workspace.version)}`;

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const present = await Promise.all(PACKAGE_FILES.map(async ([source]) => isFile(join(root, source))));
  const files = PACKAGE_FILES.filter((_, index) => present[index]);
  // The folders and files of the package do not overlap, so they are copied at the same time.
  await Promise.all([
    ...PACKAGE_FOLDERS.map(async ([folder, excluded]) =>
      cp(join(root, folder), join(out, folder), {
        recursive: true,
        filter: source => {
          const path = relative(join(root, folder), source).split(sep).join('/');
          return !source.endsWith('.DS_Store') && excluded.every(e => !(path === e || path.startsWith(`${e}/`)));
        },
      }),
    ),
    ...files.map(async ([source, target]) => {
      await mkdir(dirname(join(out, target)), { recursive: true });
      await cp(join(root, source), join(out, target));
    }),
  ]);
  const packed = (await readdir(out, { recursive: true, encoding: 'utf8' })).map(path => path.split(sep).join('/'));
  const paths = new Set(packed);
  const inPackage = (path: string): string | undefined => {
    const file = files.find(([source]) => source === path);
    if (file) return file[1];
    const inFolder = PACKAGE_FOLDERS.some(([folder]) => path === folder || path.startsWith(`${folder}/`));
    return inFolder && paths.has(path) ? path : undefined;
  };
  await Promise.all(
    packed
      .filter(path => path.endsWith('.md'))
      .map(async at => {
        const source = files.find(([, target]) => target === at)?.[0] ?? at;
        const text = await readFile(join(out, at), 'utf8');
        await writeFile(join(out, at), rewriteLinks(text, source, at, tag, inPackage));
      }),
  );
  await Promise.all(
    packed
      .filter(path => path.endsWith('.tokens.json'))
      .map(async at => {
        const text = await readFile(join(out, at), 'utf8');
        await writeFile(join(out, at), pinLinks(text, tag));
      }),
  );
  await writeFile(join(out, 'package.json'), `${JSON.stringify(packageManifest(workspace), undefined, 2)}\n`);
  return relative(root, out).split(sep).join('/');
}

if (process.argv[1] === import.meta.filename) {
  const root = fileURLToPath(new URL('../..', import.meta.url));
  process.stdout.write(`${await pack(root)}\n`);
}
