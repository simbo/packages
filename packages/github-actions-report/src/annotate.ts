import { relative, resolve } from 'node:path';

import { error, warning } from '@actions/core';
import isPathInside from 'is-path-inside';

import type { AnnotateOptions, Annotation } from './github-actions-report.types.js';
import { toPosixPath } from './to-posix-path.js';

/**
 * Returns the path of a file relative to the workspace, for an annotation.
 *
 * GitHub shows an annotation at its file only if the path is relative to the
 * workspace, with forward slashes also on Windows. The paths are compared as
 * they are, so pass the workspace and the root with symbolic links resolved.
 *
 * @param workspace - The absolute directory of the checkout.
 * @param rootDir - The absolute directory the file is relative to.
 * @param file - The file, relative to the root or absolute.
 * @returns The path relative to the workspace with forward slashes, or
 * `undefined` if the file is not inside the workspace.
 */
export function annotationPath(workspace: string, rootDir: string, file: string): string | undefined {
  const path = resolve(rootDir, file);
  return isPathInside(path, workspace) ? toPosixPath(relative(workspace, path)) : undefined;
}

/**
 * Reports annotations with `@actions/core`: errors if they fail the action,
 * warnings otherwise.
 *
 * An annotation with a file inside the workspace is shown at its file and line,
 * such as in the diff of a pull request. An annotation with a file outside of
 * the workspace gets no location; its absolute path and line are appended to
 * the message instead, as ` (/path/to/file:3)`.
 *
 * @param annotations - The annotations.
 * @param options - The workspace, the root of relative files, whether the
 * annotations fail the action, and their title.
 */
export function annotate(annotations: Annotation[], options: AnnotateOptions): void {
  const { workspace, rootDir = workspace, failing, title } = options;
  const report = failing ? error : warning;
  for (const { message, file, line } of annotations) {
    if (file === undefined) {
      report(message, { title });
      continue;
    }
    const path = annotationPath(workspace, rootDir, file);
    if (path === undefined) {
      const location = line === undefined ? resolve(rootDir, file) : `${resolve(rootDir, file)}:${line}`;
      report(`${message} (${location})`, { title });
    } else {
      report(message, { title, file: path, ...(line !== undefined && { startLine: line }) });
    }
  }
}
