---
'@simbo/platform-check': patch
'@simbo/platform-check-cli': patch
---

Use the defaults for a configuration file with only comments instead of failing
to parse it.

- A file with only blank lines, comments and the document markers `---` and
  `...` is a configuration with the defaults, like an empty file.
