import type { ClirkOptions } from '@simbo/clirk';

/**
 * The options of the CLI for `clirk`: arguments, help and version.
 */
export const CLI_CONFIG: ClirkOptions = {
  importMetaDirname: import.meta.dirname,
  argsOptions: {
    string: ['config'],
    boolean: ['json'],
    alias: { config: ['c'] },
  },
  title: 'Platform Check CLI',
  icon: '🧭',
  description: [
    "Checks whether a repository's Node.js and ECMAScript platform targets are still current.",
    ' ',
    'It checks engines, @types/node and .nvmrc against the Node.js release schedule, and lib, target and resolveJsonModule of TypeScript configurations against the supported environments.',
    ' ',
    'Exits with 0 if everything is current, 1 if there are findings, and 2 on errors.',
    ' ',
    'The base path for all relative paths will be the root path of the monorepo detected from the current working directory, or the current working directory itself.',
  ],
  examples: 'platform-check [OPTIONS]',
  options: {
    config: [
      'A custom path to a YAML, JavaScript or TypeScript configuration file.',
      'Defaults to "platform-check.config.(yml|yaml|ts|js)".',
    ],
    json: ['Prints the result as JSON instead of a report.'],
  },
};
