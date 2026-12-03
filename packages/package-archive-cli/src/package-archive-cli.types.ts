/**
 * Runs a command without a shell and returns its standard output.
 */
export type CommandRunner = (command: string, args: readonly string[], cwd: string) => Promise<string>;

/**
 * Runs a command without a shell, with the standard streams of the terminal,
 * so that prompts such as a login or a one-time password reach the user.
 */
export type InteractiveRunner = (command: string, args: readonly string[], cwd: string) => Promise<void>;

/**
 * The environment of the CLI. Every part can be replaced, for example in tests.
 */
export interface CliRuntime {
  /**
   * The working directory: the Git repository for the default `--repo`, and
   * the directory whose `.npmrc` applies to `pnpm publish`.
   *
   * @default process.cwd()
   */
  workingDir: string;

  /**
   * Runs `gh`.
   */
  run: CommandRunner;

  /**
   * Runs `pnpm publish`.
   */
  runInteractive: InteractiveRunner;

  /**
   * Asks a yes/no question; resolves to `true` for yes.
   */
  confirm: (question: string) => Promise<boolean>;

  /**
   * Whether standard input and output are a terminal.
   */
  isInteractive: boolean;

  /**
   * Creates a new directory for the download and returns its path.
   */
  createDirectory: () => Promise<string>;
}

/**
 * A GitHub repository.
 */
export interface GitHubRepository {
  /**
   * The host, such as `github.com`.
   */
  host: string;

  /**
   * The owner.
   */
  owner: string;

  /**
   * The repository name.
   */
  name: string;
}

/**
 * The validated arguments of the CLI.
 */
export interface CliArgs {
  /**
   * The command.
   */
  command: 'check' | 'publish';

  /**
   * The release tag.
   */
  tag: string;

  /**
   * The repository as given, if any.
   */
  repo: string | undefined;

  /**
   * The tag template.
   */
  tagFormat: string;

  /**
   * The registry to pass to `pnpm publish`, if any.
   */
  registry: string | undefined;
}

/**
 * A downloaded and verified release archive.
 */
export interface PreparedRelease {
  /**
   * The package name.
   */
  name: string;

  /**
   * The package version.
   */
  version: string;

  /**
   * The absolute path of the archive.
   */
  archive: string;

  /**
   * The SHA-256 digest of the archive.
   */
  digest: string;

  /**
   * Whether the package is private.
   */
  private: boolean;
}
