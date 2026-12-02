---
'packages-changelog': patch
---

Check in the Checks workflow that the packages list is current.

- The job `packages` regenerates the package count in `README.md` and
  `PACKAGES.md` and fails if either file changes.
