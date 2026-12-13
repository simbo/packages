import { log } from 'node:console';

import { success } from '@simbo/cli-output';
import { clirk } from '@simbo/clirk';
import { getRemoteRepository, GitHubRepositoryError } from '@simbo/github-repository';
import {
  formatGitHubRepository,
  GitHubRepositoryFormatError,
  parseGitHubRepository,
  type GitHubRepository,
} from '@simbo/github-utils';
import { parseTag, parseTagTemplate, ReleaseTagError, TagTemplateError, type TagTemplate } from '@simbo/release-tag';
import { UserFacingError } from '@simbo/user-facing-error';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import type { CliRuntime } from './package-archive-cli.types.js';
import { prepareRelease } from './prepare-release.js';
import { createRuntime } from './runtime.js';

const NAME_PLACEHOLDER = '{name}';

/**
 * The main entry point for the Package Archive CLI.
 *
 * @param runtime - Parts of the runtime to replace, for example in tests.
 * @returns The exit code: 0 if the archive is verified, and published or not to be published.
 * @throws {UserFacingError} If the arguments, the release, the download, the verification or the publish fail.
 */
export async function packageArchiveCli(runtime: Partial<CliRuntime> = {}): Promise<number> {
  const { workingDir, run, runInteractive, confirm, isInteractive, createDirectory } = {
    ...createRuntime(),
    ...runtime,
  };
  const { args } = await clirk(CLI_CONFIG);
  const { command, tag, repo, tagFormat, registry } = validateArgs(args);
  if (command === 'publish' && !isInteractive) {
    throw new UserFacingError('Publishing needs an interactive terminal.', {
      hint: 'Use "check" to verify without publishing.',
    });
  }

  const template = toUserFacing(() => parseTemplate(tagFormat));
  // Fails on an invalid tag before anything is downloaded.
  const parsed = toUserFacing(() => parseTag(template, tag));
  const repository = await resolveRepository(repo, workingDir);

  const directory = await createDirectory();
  log(`📥 Downloading ${parsed.tag} from ${formatGitHubRepository(repository)} into ${directory}`);
  const release = await prepareRelease({ release: parsed, repository, directory, workingDir, run });
  log(
    success(`Verified ${release.name}@${release.version}${release.private ? ' (private)' : ''}`),
    `\n  ${dim('Tag:')}     ${parsed.tag}\n  ${dim('Archive:')} ${release.archive}\n  ${dim('SHA-256:')} ${release.digest}`,
  );

  if (command === 'check') {
    log('Nothing published.');
    return 0;
  }
  if (release.private) {
    log('🔒 The package is private and is not published.');
    return 0;
  }

  const publishArgs = [
    'publish',
    release.archive,
    // pnpm would publish a new scoped package as restricted without publishConfig.access.
    ...(release.access === undefined ? ['--access', 'public'] : []),
    '--no-git-checks',
    ...(registry === undefined ? [] : ['--registry', registry]),
  ];
  const packageId = `${release.name}@${release.version}`;
  log('🔍 Previewing the publish with pnpm publish --dry-run (nothing is published yet):');
  await toUserFacingAsync(
    async () => runInteractive('pnpm', [...publishArgs, '--dry-run'], workingDir),
    'The dry run of pnpm publish failed',
  );
  // pnpm ends the dry run with a warning that it skips publishing, which reads as if the whole command does.
  log(dim('Preview done; nothing has been published yet.'));
  const target = registry === undefined ? 'the registry shown above' : redactCredentials(registry);
  if (!(await confirm(`Publish ${packageId} to ${target} for real? [y/N] `))) {
    log(`Cancelled. Nothing published; the archive stays in ${directory}.`);
    return 0;
  }
  await toUserFacingAsync(async () => runInteractive('pnpm', publishArgs, workingDir), 'pnpm publish failed');
  log(
    success(`Published ${packageId} to ${target}.`),
    `\n  ${dim('The registry may take a few minutes to show the new version.')}`,
  );
  return 0;
}

/**
 * Removes the user name and password from a registry URL before it is shown.
 *
 * @param registry - The registry URL.
 * @returns The URL without credentials, or the value unchanged if it is no URL.
 */
function redactCredentials(registry: string): string {
  if (!URL.canParse(registry)) return registry;
  const url = new URL(registry);
  if (url.username === '' && url.password === '') return registry;
  url.username = '';
  url.password = '';
  return url.href;
}

/**
 * Determines the repository from the option or the `origin` remote.
 *
 * @param repo - The value of `--repo`, if given.
 * @param workingDir - The working directory in the Git repository.
 * @returns The repository.
 * @throws {UserFacingError} If the option is invalid or the `origin` remote is no GitHub repository.
 */
async function resolveRepository(repo: string | undefined, workingDir: string): Promise<GitHubRepository> {
  try {
    return repo === undefined ? await getRemoteRepository({ cwd: workingDir }) : parseGitHubRepository(repo);
  } catch (error) {
    if (!(error instanceof GitHubRepositoryError || error instanceof GitHubRepositoryFormatError)) throw error;
    throw new UserFacingError(error.message, {
      cause: error,
      hint: repo === undefined ? 'Pass the repository with --repo [HOST/]OWNER/NAME.' : true,
    });
  }
}

/**
 * Parses the tag template, which must contain `{name}`.
 *
 * @param format - The template.
 * @returns The template.
 * @throws {UserFacingError} If the template has no `{name}`.
 * @throws {TagTemplateError} If the template is invalid.
 */
function parseTemplate(format: string): TagTemplate {
  const template = parseTagTemplate(format);
  if (!template.placeholders.has('name')) {
    throw new UserFacingError(
      `The tag template "${format}" has no ${NAME_PLACEHOLDER}, which the archive check needs.`,
      true,
    );
  }
  return template;
}

/**
 * Runs a function and turns tag errors into errors for the user.
 *
 * @param fn - The function.
 * @returns The result of the function.
 * @throws {UserFacingError} If the function throws a tag or template error.
 */
function toUserFacing<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof ReleaseTagError || error instanceof TagTemplateError) {
      throw new UserFacingError(error.message, { cause: error, hint: true });
    }
    throw error;
  }
}

/**
 * Runs a command and turns its failure into an error for the user.
 *
 * @param fn - The function that runs the command.
 * @param message - The message of the error.
 * @throws {UserFacingError} If the command fails.
 */
async function toUserFacingAsync(fn: () => Promise<void>, message: string): Promise<void> {
  try {
    await fn();
  } catch (error) {
    throw UserFacingError.from(error, message);
  }
}
