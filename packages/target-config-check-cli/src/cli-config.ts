import type { ClirkOptions } from '@simbo/clirk';

/**
 * The options of the CLI for `clirk`: arguments, help and version.
 */
export const CLI_CONFIG: ClirkOptions = {
  importMetaDirname: import.meta.dirname,
  argsOptions: {
    boolean: ['json'],
  },
  title: 'Target Config Check CLI',
  icon: '🎯',
  description: [
    'Checks whether every package of a repository is configured for the environment it targets.',
    ' ',
    'The target follows from package.json: engines.node is node, browserslist is browser, both are universal. It checks the TypeScript, ESLint, Vitest, Browserslist and sideEffects settings against the shared @simbo presets for the target.',
    ' ',
    'Exits with 0 if every package matches its target, 1 if there are findings, and 2 on errors.',
    ' ',
    'It checks the root and all workspaces of the monorepo detected from the current working directory, or the package in the current working directory.',
  ],
  examples: 'target-config-check [OPTIONS]',
  options: {
    json: ['Prints the result as JSON instead of a report.'],
  },
};
