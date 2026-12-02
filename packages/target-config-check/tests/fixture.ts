import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * A temporary directory for a test.
 */
export interface Fixture {
  /**
   * The absolute path of the directory.
   */
  root: string;

  /**
   * Writes files, creating their directories; objects are written as JSON.
   */
  write: (files: Record<string, string | object>) => Promise<void>;

  /**
   * Removes the directory.
   */
  cleanup: () => Promise<void>;
}

const TSCONFIG = 'node_modules/@simbo/tsconfig';
const BROWSERSLIST_CONFIG = 'node_modules/@simbo/browserslist-config';
const TSCONFIG_PRESETS = ['base', 'node', 'browser', 'universal', 'vite', 'vue'];
const TSCONFIG_EXPORTS = Object.fromEntries(
  TSCONFIG_PRESETS.map(preset => [`./${preset}`, `./configs/tsconfig.${preset}.json`]),
);

/**
 * The installed preset packages.
 */
const PRESETS: Record<string, object> = {
  [`${TSCONFIG}/package.json`]: {
    name: '@simbo/tsconfig',
    exports: TSCONFIG_EXPORTS,
  },
  [`${TSCONFIG}/configs/tsconfig.base.json`]: { compilerOptions: { strict: true } },
  [`${TSCONFIG}/configs/tsconfig.node.json`]: { extends: './tsconfig.base.json' },
  [`${TSCONFIG}/configs/tsconfig.browser.json`]: { extends: './tsconfig.base.json' },
  [`${TSCONFIG}/configs/tsconfig.universal.json`]: { extends: './tsconfig.base.json' },
  [`${TSCONFIG}/configs/tsconfig.vite.json`]: { extends: './tsconfig.browser.json' },
  [`${TSCONFIG}/configs/tsconfig.vue.json`]: { extends: './tsconfig.vite.json' },
  [`${BROWSERSLIST_CONFIG}/package.json`]: {
    name: '@simbo/browserslist-config',
    exports: { '.': './index.json', './legacy': './legacy.json' },
  },
  [`${BROWSERSLIST_CONFIG}/index.json`]: ['defaults'],
  [`${BROWSERSLIST_CONFIG}/legacy.json`]: ['defaults', 'ie 11'],
};

/**
 * Creates a temporary directory outside the repository with the shared
 * presets installed in `node_modules`, as a package manager would.
 *
 * `@simbo/tsconfig` has the presets of the real package with the same
 * `extends` chain. `@simbo/browserslist-config` exports a `legacy` sub-path.
 *
 * @returns The fixture.
 */
export async function createFixture(): Promise<Fixture> {
  const directory = await mkdtemp(join(tmpdir(), 'target-config-check-'));
  const root = await realpath(directory);
  const write = async (files: Record<string, string | object>): Promise<void> => {
    for (const [path, content] of Object.entries(files)) {
      const file = join(root, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, typeof content === 'string' ? content : JSON.stringify(content, undefined, 2));
    }
  };
  await write(PRESETS);
  return { root, write, cleanup: async () => rm(root, { recursive: true, force: true }) };
}

/**
 * `engines` of a package that runs in Node.js.
 */
export const engines = { node: '^24.15.0 || >=26.0.0' };

/**
 * `browserslist` of a package that runs in browsers.
 */
export const browserslist = ['extends @simbo/browserslist-config'];

/**
 * Builds the configuration files of a package for a target.
 *
 * @param target - The target of the presets and configurations.
 * @param environment - The Vitest environment.
 * @returns The configuration files.
 */
export function configurations(target: string, environment = 'node'): Record<string, string | object> {
  return {
    'tsconfig.json': `{\n  // comments are allowed\n  "extends": "@simbo/tsconfig/${target}",\n}\n`,
    'tsconfig.build.json': { extends: './tsconfig.json', include: ['src'] },
    'eslint.config.ts': [
      "import { configs } from '@simbo/eslint-config';",
      `export default defineConfig([{ extends: [configs.${target}.recommended] }]);`,
      '',
    ].join('\n'),
    'vitest.config.ts': `export default defineConfig({ test: { environment: '${environment}' } });\n`,
  };
}

/**
 * Prefixes the keys of a record of files with a directory.
 *
 * @param directory - The directory.
 * @param files - The files.
 * @returns The files inside the directory.
 */
export function inside(directory: string, files: Record<string, string | object>): Record<string, string | object> {
  return Object.fromEntries(Object.entries(files).map(([path, content]) => [`${directory}/${path}`, content]));
}
