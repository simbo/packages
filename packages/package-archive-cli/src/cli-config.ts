import type { ClirkOptions } from '@simbo/clirk';

/**
 * The options of the CLI for `clirk`: arguments, help and version.
 */
export const CLI_CONFIG: ClirkOptions = {
  importMetaDirname: import.meta.dirname,
  argsOptions: {
    string: ['repo', 'tag-format', 'registry'],
  },
  title: 'Package Archive CLI',
  icon: '📦',
  description: [
    'Downloads the package archive and SHA256SUMS of a published stable GitHub release with the GitHub CLI, verifies the archive against the tag, and publishes it.',
    ' ',
    'check verifies only. publish verifies, previews the publish with pnpm publish --dry-run, which shows the registry, asks whether to publish for real, and then runs pnpm publish with the verified archive, without rebuilding or repacking. It needs an interactive terminal; private packages are verified, not published.',
    ' ',
    'The download stays in a temporary directory for inspection. Requires the GitHub CLI, logged in, pnpm and tar.',
  ],
  examples: 'package-archive <check|publish> <TAG> [OPTIONS]',
  parameters: {
    COMMAND: ['check: download and verify', 'publish: download, verify and publish'],
    TAG: ['The release tag, such as "@scope/name/v1.2.3".'],
  },
  options: {
    repo: [
      'The GitHub repository as [HOST/]OWNER/NAME.',
      'Default: the GitHub repository of the "origin" remote of the working directory',
    ],
    'tag-format': ['The tag template; it must contain {name}.', 'Default: "{name}/v{version}"'],
    registry: ['The registry passed to pnpm publish.', 'Default: the registry that pnpm configures'],
  },
};
