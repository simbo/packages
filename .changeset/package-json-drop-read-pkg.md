---
'@simbo/package-json': patch
---

Replace `read-pkg` and `write-package`, which depend on
`normalize-package-data`, with a plain read and `write-json-file`.

- `readPackageJson()` parses the file with `JSON.parse`; it never normalized.
- `writePackageJson()` writes with `write-json-file`, which `write-package` used
  too: still atomically, creating missing directories and keeping the
  indentation and trailing newline of an existing file. Empty dependency objects
  are still removed and dependencies sorted.
- `normalize-package-data`, `lru-cache` and the `spdx-*` data no longer reach
  the dependency tree or bundles of dependents.
- A file with invalid JSON is rejected with the message of `JSON.parse`, without
  the code frame of `parse-json`.
