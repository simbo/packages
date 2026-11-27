// Packs the brand kit into dist/, the content of the npm package: the avatar, artwork, bot, and graphics files, the design tokens, the brand guide with its decisions, figures, and the exploration of the artwork, the license, the usage policy, the changelog, and the README. Links fit the package; links that leave it point to the release tag on GitHub.
// Usage: node kit/pack.ts; prints the path of the packed folder.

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
 * Single files of the package, as source in the repository and path in the package.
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
 * Removes comments and fits the links of a text to its place in the package.
 * Relative links resolve from the file in the repository, so they also work on GitHub. A link to a file in the
 * package becomes relative to the file in the package; any other relative link points to the release tag.
 *
 * @param markdown - The Markdown text.
 * @param source - The path of the file in the repository.
 * @param at - The path of the file in the package.
 * @param tag - The release tag.
 * @param inPackage - Returns the path in the package of a path in the repository, if the package holds it.
 * @returns The rewritten text.
 */
export function rewriteLinks(
  markdown: string,
  source: string,
  at: string,
  tag: string,
  inPackage: (path: string) => string | undefined,
): string {
  // Repeated until no comment is left, so none can form from the rest of another.
  let text = markdown;
  let previous: string;
  do {
    previous = text;
    text = text.replaceAll(/<!--[\s\S]*?-->\n*/g, '');
  } while (text !== previous);
  return text.replaceAll(/\]\(([^)\s#]+)(#[^)\s]*)?\)/g, (match, ...groups) => {
    const [target, hash = ''] = groups as [string, string | undefined];
    if (/^[a-z]+:/i.test(target)) return match;
    const folder = target.endsWith('/');
    const path = posix.normalize(posix.join(posix.dirname(source), target)).replace(/\/$/, '');
    const packed = inPackage(path);
    if (packed !== undefined) {
      return `](${posix.relative(posix.dirname(at), packed)}${folder ? '/' : ''}${hash})`;
    }
    return `](${REPOSITORY}/${folder ? 'tree' : 'blob'}/${tag}/${WORKSPACE}/${path}${hash})`;
  });
}

/**
 * Packs the brand kit, the content of the npm package.
 *
 * @param root - The root of the repository.
 * @param out - The folder to pack into, emptied first.
 * @returns The path of the packed folder, relative to the root.
 */
export async function pack(root: string, out = join(root, 'dist')): Promise<string> {
  const { name, version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as {
    name: string;
    version: string;
  };
  const tag = `${name}/v${version}`;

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
  return relative(root, out).split(sep).join('/');
}

if (process.argv[1] === import.meta.filename) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  process.stdout.write(`${await pack(root)}\n`);
}
