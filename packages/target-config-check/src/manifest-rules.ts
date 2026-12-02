import { join } from 'node:path';

import { readOptional, resolveFrom } from './files.js';
import type { Problem } from './internal.types.js';

const BROWSERSLIST_CONFIG = '@simbo/browserslist-config';

/**
 * The files besides `package.json` that Browserslist reads its queries from.
 */
const BROWSERSLIST_FILES = ['.browserslistrc', 'browserslist'];

/**
 * Checks that a package declares Browserslist in its manifest and extends the
 * shared configuration there. A sub-path of the shared configuration is
 * accepted if the installed package exports it.
 *
 * @param manifest - The parsed `package.json`.
 * @param directory - The package directory.
 * @returns The problems found.
 */
export async function checkBrowserslist(manifest: Record<string, unknown>, directory: string): Promise<Problem[]> {
  const problems: Problem[] = [];
  if (manifest.browserslist !== undefined && !(await extendsSharedConfig(manifest.browserslist, directory))) {
    problems.push({
      file: 'package.json',
      rule: 'browserslist',
      message: `\`browserslist\` must be an array that starts with \`extends ${BROWSERSLIST_CONFIG}\``,
    });
  }
  const files = await Promise.all(
    BROWSERSLIST_FILES.map(async file => ((await readOptional(join(directory, file))) === undefined ? [] : [file])),
  );
  for (const file of files.flat()) {
    problems.push({
      file,
      rule: 'browserslist',
      message: `declare \`browserslist\` in package.json instead of ${file}`,
    });
  }
  return problems;
}

/**
 * Checks whether a `browserslist` field starts with the shared configuration.
 *
 * @param browserslist - The `browserslist` field of the manifest.
 * @param directory - The package directory to resolve sub-paths from.
 * @returns Whether the field extends the shared configuration.
 */
async function extendsSharedConfig(browserslist: unknown, directory: string): Promise<boolean> {
  const [first] = Array.isArray(browserslist) ? (browserslist as unknown[]) : [];
  if (typeof first !== 'string') return false;
  if (first === `extends ${BROWSERSLIST_CONFIG}`) return true;
  return (
    first.startsWith(`extends ${BROWSERSLIST_CONFIG}/`) &&
    (await resolveFrom(directory, first.slice('extends '.length))) !== undefined
  );
}

/**
 * Checks that a public package tells bundlers whether its modules have side
 * effects. Bundlers also process packages that run in Node.js, so this applies
 * to every target. Any value is accepted, because a package that ships CSS or
 * a CLI must list those files as side effects. Private packages are not
 * bundled by others and are not checked.
 *
 * @param manifest - The parsed `package.json`.
 * @returns The problems found.
 */
export function checkSideEffects(manifest: Record<string, unknown>): Problem[] {
  return manifest.private === true || manifest.sideEffects !== undefined
    ? []
    : [
        {
          file: 'package.json',
          rule: 'side-effects',
          message: '`sideEffects` must be declared for a public package',
        },
      ];
}
