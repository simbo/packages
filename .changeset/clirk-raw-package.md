---
'@simbo/clirk': minor
---

Read the CLI's `package.json` as it is instead of normalizing it.

- `name` and `version` must be non-empty strings; otherwise clirk throws
  `Invalid package.json in <path>: …`. The normalization turned a missing name
  or version into an empty string.
- `context.package` has the new exported type `ClirkPackage`, with the same
  shape as before: `name` and `version` are strings, all other fields are raw.
- A `bin` given as a string no longer becomes an object keyed by the package
  name, so the command name falls back to the name it was called with.
- A missing `homepage` is no longer derived from `repository`.

Impact: a CLI whose `package.json` has no `name` or `version` now fails at
startup with the new error; add both fields. A CLI with a string `bin` and no
`name` option shows the command name it was called with; set `name` to keep the
old one.
