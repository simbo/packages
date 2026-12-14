---
'@simbo/github-actions-utils': minor
---

Accept the runner directories themselves in `resolveInRunnerDirectory()` and
`assertInRunnerDirectory()` with the new option `allowRoots`.

- `resolveInRunnerDirectory(path, { allowRoots: true })` and
  `assertInRunnerDirectory(path, { allowRoots: true })` accept the workspace
  from `GITHUB_WORKSPACE` and the temporary directory from `RUNNER_TEMP`
  themselves, not only paths inside them, such as a directory input that
  defaults to the workspace.
- Symbolic links are resolved as before, so a link to the workspace counts as
  the workspace, and the resolved path is returned.
- `allowRoots` defaults to `false`, so existing calls behave as before.
- The new type `RunnerDirectoryOptions` describes the options.
