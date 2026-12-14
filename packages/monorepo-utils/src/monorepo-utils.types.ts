import type { PackageJson, SetRequired } from 'type-fest';

/**
 * Metadata for a workspace.
 */
export interface WorkspaceMetadata {
  /**
   * The name from the workspace's package.json file.
   */
  name: string;

  /**
   * The version from the workspace's package.json file.
   */
  version: string;

  /**
   * The description from the workspace's package.json file.
   */
  description: string;

  /**
   * The private status from the workspace's package.json file.
   */
  private: boolean;

  /**
   * The relative path to the workspace from the root of the repository.
   */
  relativePath: string;

  /**
   * The absolute path to the workspace.
   */
  absolutePath: string;

  /**
   * The folder name of the workspace.
   */
  folderName: string;

  /**
   * The validated package.json for the workspace.
   */
  packageJson: ValidatedPackageJson;

  /**
   * The content of the workspace's README.md file.
   */
  readme: string;

  /**
   * The H1 title of the workspace's README.md file as plain text, without images, HTML tags, links, and formatting.
   */
  title: string;
}

/**
 * A validated package.json file that includes name, version, and description.
 */
export type ValidatedPackageJson = SetRequired<PackageJson, 'name' | 'version' | 'description'>;

/**
 * Options for finding the monorepo root.
 */
export interface FindMonorepoRootOptions {
  /**
   * The directory to start the search from.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;
}

/**
 * Options for `getPackagePathByName`.
 */
export interface GetPackagePathByNameOptions {
  /**
   * A directory inside the monorepo; the root is searched from there.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;

  /**
   * Whether to return an absolute path or a path relative to the monorepo root.
   * Defaults to false (relative path).
   *
   * @default false
   */
  absolute?: boolean;
}

/**
 * Options for getting workspace metadata.
 */
export interface GetWorkspaceMetadataOptions {
  /**
   * The working directory to get the workspace metadata from.
   * Should be the path to the root of the repository.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;
}

/**
 * Options for finding the package root.
 */
export interface FindPackageRootOptions {
  /**
   * The directory to start the search from.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;
}

/**
 * The root of a monorepo or of a single package.
 */
export interface PackageRoot {
  /**
   * The absolute path of the root.
   */
  path: string;

  /**
   * Whether the root is a monorepo root.
   */
  monorepo: boolean;
}

/**
 * Options for finding the package paths.
 */
export interface FindPackagePathsOptions {
  /**
   * The directory to start the search from.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;

  /**
   * Whether to include the root package of a monorepo in front of its
   * workspaces. Outside of a monorepo, the root package is always included.
   *
   * @default false
   */
  includeRoot?: boolean;

  /**
   * Whether to reject if no monorepo contains the working directory, before
   * anything is read, instead of using the nearest package or returning
   * `undefined`.
   *
   * @default false
   */
  requireMonorepo?: boolean;
}

/**
 * Options that require a monorepo, for which the packages are always found.
 */
export interface RequireMonorepoOptions {
  /**
   * Reject if no monorepo contains the working directory.
   */
  requireMonorepo: true;
}

/**
 * The path of a package.
 */
export interface PackagePath {
  /**
   * The path relative to the root; an empty string for the root itself.
   */
  relativePath: string;

  /**
   * The absolute path.
   */
  absolutePath: string;

  /**
   * Whether the package is the root package.
   */
  isRoot: boolean;
}

/**
 * The root of a monorepo or of a single package, and the paths of its packages.
 */
export interface PackagePaths extends PackageRoot {
  /**
   * The paths of the packages: in a monorepo the workspaces from its
   * configuration, sorted by path, and with `includeRoot` the root package
   * first; outside of a monorepo only the nearest package.
   */
  packages: PackagePath[];
}

/**
 * Options for reading the packages.
 */
export interface ReadPackagesOptions extends FindPackagePathsOptions {
  /**
   * The number of packages to read at the same time: a positive integer or `Infinity`.
   * If not specified, it will default to 10 in non-CI environments and 5 in CI environments.
   *
   * @default process.env.CI ? 5 : 10
   */
  concurrency?: number;
}

/**
 * The metadata of a package.
 */
export interface PackageInfo extends WorkspaceMetadata {
  /**
   * Whether the package is the root package.
   */
  isRoot: boolean;
}

/**
 * The root of a monorepo or of a single package, and the metadata of its packages.
 */
export interface RepositoryPackages extends PackageRoot {
  /**
   * The metadata of the packages, in the order of `PackagePaths.packages`.
   */
  packages: PackageInfo[];
}

/**
 * The manifest of a package, as read by `readPackageManifests()`.
 */
export interface PackageManifest
  extends
    Pick<WorkspaceMetadata, 'name' | 'private' | 'relativePath' | 'absolutePath' | 'folderName'>,
    Pick<PackageInfo, 'isRoot'> {
  /**
   * The version from the package.json file, or `undefined` if it has none.
   */
  version: string | undefined;

  /**
   * The package.json file as read, without normalizing it.
   */
  packageJson: PackageJson;
}

/**
 * The root and the manifests of its packages.
 */
export interface RepositoryManifests extends PackageRoot {
  /**
   * The manifests of the packages, in the order of `PackagePaths.packages`.
   */
  packages: PackageManifest[];
}
