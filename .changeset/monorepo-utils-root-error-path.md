---
'@simbo/monorepo-utils': patch
---

Name the root as `.` in the error messages of `getWorkspaceMetadata()`.

- Before, a message for the root showed an empty path, such as
  `Invalid package.json at : version is required`.
