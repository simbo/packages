import type { ClirkOptions } from '@simbo/clirk';

/**
 * The options of the CLI for `clirk`: arguments, help and version.
 */
export const CLI_CONFIG: ClirkOptions = {
  importMetaDirname: import.meta.dirname,
  argsOptions: {
    string: ['config', 'filter'],
    alias: { config: ['c'], filter: ['f'] },
  },
  title: 'pnpm License Check CLI',
  icon: '📜',
  description: [
    'Checks the licenses of the production dependencies in pnpm workspaces against allowed SPDX licenses.',
    ' ',
    'It runs "pnpm licenses list --json --prod" with the configured filters and reports every package version whose license is not allowed, and every stale exception.',
    ' ',
    'Exits with 0 if all licenses are allowed, 1 if there are violations or stale exceptions, and 2 on errors.',
    ' ',
    'The base path for all relative paths will be the root path of the monorepo detected from the current working directory, or the current working directory itself.',
  ],
  examples: 'pnpm-license-check [OPTIONS]',
  options: {
    config: [
      'A custom path to a YAML, JavaScript or TypeScript configuration file.',
      'Defaults to "pnpm-license-check.config.(yml|yaml|ts|js)".',
    ],
    filter: [
      'A pnpm filter that selects the workspaces to check; can be repeated.',
      'Replaces the filters of the configuration file.',
    ],
  },
};
