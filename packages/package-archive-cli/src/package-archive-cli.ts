import { log } from 'node:console';

import { success } from '@simbo/cli-output';
import { clirk } from '@simbo/clirk';
import { parseTag, parseTagTemplate, ReleaseTagError, TagTemplateError, type TagTemplate } from '@simbo/release-tag';
import { UserFacingError } from '@simbo/user-facing-error';
import { dim } from 'yoctocolors';

import { validateArgs } from './args-schema.js';
import { CLI_CONFIG } from './cli-config.js';
import { getOriginRepository, parseRepositoryOption } from './github-repository.js';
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

  const template = toUserFacing(() => parseTemplate(tagFormat));
  // Fails on an invalid tag before anything is downloaded.
  const parsed = toUserFacing(() => parseTag(template, tag));
  if (command === 'publish' && !isInteractive) {
    throw new UserFacingError('Publishing needs an interactive terminal.', {
      hint: 'Use "check" to verify without publishing.',
    });
  }
  const repository = repo === undefined ? await getOriginRepository(workingDir) : parseRepositoryOption(repo);

  const directory = await createDirectory();
  log(`📥 Downloading ${parsed.tag} from ${repository.host}/${repository.owner}/${repository.name} into ${directory}`);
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
    '--access',
    'public',
    '--no-git-checks',
    ...(registry === undefined ? [] : ['--registry', registry]),
  ];
  await toUserFacingAsync(
    async () => runInteractive('pnpm', [...publishArgs, '--dry-run'], workingDir),
    'The dry run of pnpm publish failed',
  );
  if (!(await confirm('Publish this verified archive? [y/N] '))) {
    log(`Cancelled. Nothing published; the archive stays in ${directory}.`);
    return 0;
  }
  await toUserFacingAsync(async () => runInteractive('pnpm', publishArgs, workingDir), 'pnpm publish failed');
  log(success(`Published ${release.name}@${release.version}.`));
  return 0;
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
