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
 * Options for getting workspace paths.
 */
export interface GetWorkspacePathsOptions {
  /**
   * A directory inside the monorepo; the root is searched from there.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;

  /**
   * Whether to return absolute paths or paths relative to the monorepo root.
   * Defaults to false (relative paths).
   *
   * @default false
   */
  absolutePaths?: boolean;
}

/**
 * Options for reading workspaces.
 */
export interface ReadWorkspacesOptions {
  /**
   * A directory inside the monorepo; the root is searched from there.
   * Defaults to the current working directory.
   *
   * @default process.cwd()
   */
  workingDir?: string;

  /**
   * The number of workspaces to read at the same time: a positive integer or `Infinity`.
   * If not specified, it will default to 10 in non-CI environments and 5 in CI environments.
   *
   * @default process.env.CI ? 5 : 10
   */
  concurrency?: number;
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
