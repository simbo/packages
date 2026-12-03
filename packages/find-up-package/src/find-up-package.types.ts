import type { PackageJson } from 'type-fest';

/**
 * Options for the findUpPackage function.
 */
export interface Options {
  /**
   * A function that takes a path and a package.json object and
   * returns a boolean indicating whether the package.json matches the criteria.
   * The default function returns true if both the path and package.json are
   * truthy.
   */
  matchFn?: MatchFn;

  /**
   * The directory to start searching from. If not provided, the current working
   * directory will be used.
   */
  workingDir?: string;
}

/**
 * A function that takes a path and a package.json object and returns a boolean
 * indicating whether the package.json matches the criteria.
 */
export type MatchFn = (result: Package) => boolean | Promise<boolean>;

/**
 * Result of the findUpPackage function.
 */
export interface Package {
  /**
   * The absolute path to the directory containing the package.json file.
   */
  path: string;

  /**
   * The parsed package.json file.
   */
  packageJson: PackageJson;
}
