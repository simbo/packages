import { realpath } from 'node:fs/promises';
import { relative } from 'node:path';
import { cwd } from 'node:process';

import { getPackagePathByName } from '@simbo/monorepo-utils';
import { readPackageJson } from '@simbo/package-json';

import { IdentityMismatchError, WorkspaceNotFoundError } from './package-archive-error.js';
import type { ReleaseWorkspace, ReleaseWorkspaceParts } from './package-archive.types.js';

/**
 * Finds the workspace of a package in the monorepo and checks that it declares
 * the expected version.
 *
 * The caller must have checked out the release tag: a matching version alone
 * does not prove that the working tree belongs to that tag.
 *
 * @param parts - The package name and version, for example the result of `parseTag()` of `@simbo/release-tag`.
 * @param root - A directory in the monorepo, usually its root.
 * @returns The workspace directory relative to `root`, its manifest and whether it is private.
 * @throws {WorkspaceNotFoundError} If no monorepo is found or no workspace has the name.
 * @throws {IdentityMismatchError} If the workspace declares another name or version.
 * @throws {Error} If the manifest cannot be read.
 */
export async function getReleaseWorkspace(parts: ReleaseWorkspaceParts, root = cwd()): Promise<ReleaseWorkspace> {
  let path: string;
  try {
    path = await getPackagePathByName(parts.name, { workingDir: root, absolute: true });
  } catch (error) {
    throw new WorkspaceNotFoundError(parts.name, error);
  }
  const manifest = await readPackageJson(path);
  for (const field of ['name', 'version'] as const) {
    if (manifest[field] !== parts[field]) {
      throw new IdentityMismatchError('workspace', field, parts[field], manifest[field]);
    }
  }
  const dir = relative(await realpath(root), await realpath(path));
  return { dir, manifest, private: manifest.private === true };
}
