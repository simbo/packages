import { formatGitHubRepository, type GitHubRepository } from '@simbo/github-utils';
import { PackageArchiveError, verifyArchive } from '@simbo/package-archive';
import { getPackageArchiveName } from '@simbo/package-json';
import type { ParsedReleaseTag } from '@simbo/release-tag';
import { UserFacingError } from '@simbo/user-facing-error';

import type { CommandRunner, PreparedRelease } from './package-archive-cli.types.js';

/**
 * Downloads the archive and `SHA256SUMS` of a published stable GitHub release
 * with the GitHub CLI and verifies the archive against the tag.
 *
 * @param options - The parsed tag, the repository, the download directory, the working directory and the runner for `gh`.
 * @param options.release - The release tag, parsed by a template with `{name}`.
 * @param options.repository - The GitHub repository.
 * @param options.directory - The existing, empty download directory.
 * @param options.workingDir - The working directory for `gh`.
 * @param options.run - The runner for `gh`.
 * @returns The verified release archive.
 * @throws {UserFacingError} If the release is no published stable release, or the download or verification fails.
 */
export async function prepareRelease(options: {
  release: ParsedReleaseTag;
  repository: GitHubRepository;
  directory: string;
  workingDir: string;
  run: CommandRunner;
}): Promise<PreparedRelease> {
  const { release, repository, directory, workingDir, run } = options;
  const { tag, name = '', version } = release;
  const archive = getPackageArchiveName({ name, version });
  const { host, owner, name: repositoryName } = repository;

  const gh = async (args: string[], message: string): Promise<string> => {
    try {
      return await run('gh', args, workingDir);
    } catch (error) {
      throw UserFacingError.from(error, message, { hint: 'Check that the GitHub CLI is installed and logged in.' });
    }
  };

  const response = await gh(
    ['api', '--hostname', host, `repos/${owner}/${repositoryName}/releases/tags/${encodeURIComponent(tag)}`],
    `Cannot read the GitHub release ${tag} of ${owner}/${repositoryName}`,
  );
  if (!isPublishedStableRelease(response, tag)) {
    throw new UserFacingError(`${tag} is no published stable GitHub release of ${owner}/${repositoryName}.`);
  }
  await gh(
    [
      'release',
      'download',
      tag,
      '--repo',
      formatGitHubRepository(repository),
      '--pattern',
      archive,
      '--pattern',
      'SHA256SUMS',
      '--dir',
      directory,
    ],
    `Cannot download ${archive} and SHA256SUMS of ${tag}`,
  );

  try {
    const verified = await verifyArchive(directory, { name, version, archive });
    const { access } = verified.manifest.publishConfig ?? {};
    return {
      name,
      version,
      archive: verified.archive,
      digest: verified.digest,
      private: verified.private,
      access: typeof access === 'string' ? access : undefined,
    };
  } catch (error) {
    if (error instanceof PackageArchiveError) throw new UserFacingError(error.message, { cause: error });
    throw error;
  }
}

/**
 * Checks whether a response of the GitHub API is a published stable release
 * of the tag.
 *
 * @param response - The JSON response.
 * @param tag - The tag.
 * @returns Whether the release has the tag and is neither a draft nor a prerelease.
 */
function isPublishedStableRelease(response: string, tag: string): boolean {
  let release: unknown;
  try {
    release = JSON.parse(response);
  } catch {
    return false;
  }
  return (
    typeof release === 'object' &&
    release !== null &&
    'tag_name' in release &&
    release.tag_name === tag &&
    'draft' in release &&
    release.draft === false &&
    'prerelease' in release &&
    release.prerelease === false
  );
}
