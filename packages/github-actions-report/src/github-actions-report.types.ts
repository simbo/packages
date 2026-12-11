/**
 * The status of a result, shown as an icon in front of a status line.
 */
export type ReportStatus = 'success' | 'info' | 'warning' | 'failure';

/**
 * A custom icon in front of a status line, for a result that none of the
 * statuses fits, such as 🧪 for a dry run.
 */
export interface CustomStatusIcon {
  /**
   * The icon, such as an emoji; it is not escaped. An empty icon leaves out
   * the icon and the space.
   */
  icon: string;
}

/**
 * A header cell of a table in the job summary, compatible with the cells that
 * `summary.addTable()` of `@actions/core` takes.
 */
export interface HeaderCell {
  /**
   * The HTML content of the cell.
   */
  data: string;

  /**
   * Marks the cell as a header cell.
   */
  header: true;
}

/**
 * A message to annotate, optionally at a file and line.
 */
export interface Annotation {
  /**
   * The message of the annotation.
   */
  message: string;

  /**
   * The file the annotation refers to, relative to the `rootDir` of the
   * options or absolute.
   */
  file?: string;

  /**
   * The line in the file the annotation starts at, beginning with 1; ignored
   * without a file.
   */
  line?: number;
}

/**
 * The options of `annotate()`.
 */
export interface AnnotateOptions {
  /**
   * The absolute directory of the checkout, with symbolic links resolved, such
   * as the real path of `GITHUB_WORKSPACE`. Annotation paths are relative to
   * it.
   */
  workspace: string;

  /**
   * The absolute directory that relative files of the annotations are resolved
   * against, with symbolic links resolved.
   *
   * @default the workspace
   */
  rootDir?: string;

  /**
   * Whether the annotations fail the action: they are reported as errors
   * instead of warnings.
   */
  failing: boolean;

  /**
   * The title of every annotation, such as the name of the tool that reports
   * them.
   */
  title: string;
}
