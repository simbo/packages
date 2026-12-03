import type { PackageJson } from 'type-fest';

/**
 * The expected identity of a package archive, for example the result of
 * `parseTag()` of `@simbo/release-tag`.
 */
export interface ExpectedArchive {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package version. Build metadata is ignored, because `pnpm pack` drops
   * it from the archive.
   */
  version: string;

  /**
   * The file name that `SHA256SUMS` must list, for example from
   * `getPackageArchiveName()` of `@simbo/package-json`. Not checked if missing.
   */
  archive?: string;
}

/**
 * A verified package archive.
 */
export interface VerifiedArchive {
  /**
   * The absolute path of the archive.
   */
  archive: string;

  /**
   * The SHA-256 digest of the archive, as lowercase hex.
   */
  digest: string;

  /**
   * The `package.json` in the archive.
   */
  manifest: PackageJson;

  /**
   * Whether the manifest in the archive is private.
   */
  private: boolean;
}

/**
 * The package name and version to find the workspace of.
 */
export interface ReleaseWorkspaceParts {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package version that the workspace must declare.
   */
  version: string;
}

/**
 * The workspace of a release.
 */
export interface ReleaseWorkspace {
  /**
   * The workspace directory, relative to the given root, such as `packages/name`.
   */
  dir: string;

  /**
   * The `package.json` of the workspace.
   */
  manifest: PackageJson;

  /**
   * Whether the workspace is private.
   */
  private: boolean;
}

/**
 * What does not match the expected identity.
 *
 * - `name`: the package name
 * - `version`: the package version
 * - `archive`: the archive file name that `SHA256SUMS` lists
 */
export type IdentityField = 'name' | 'version' | 'archive';

/**
 * What an identity is checked of.
 */
export type IdentitySubject = 'archive' | 'workspace';

/**
 * A dependency field of a manifest.
 */
export type DependencyField = 'dependencies' | 'optionalDependencies' | 'peerDependencies' | 'devDependencies';
