---
'@simbo/platform-check-cli': patch
---

Load the configuration file with `loadConfig()` of `@simbo/platform-check`; the
format, arguments and output stay the same.

- Report YAML syntax errors and a missing `--config` file with a clear message
  instead of an internal error.
- Treat an empty configuration file as a configuration with the defaults instead
  of ignoring it.
- Load configuration files with an uppercase extension, such as `.YML`.
- Re-export `configSchema` and `Config` from `@simbo/platform-check`.
- Remove the `cosmiconfig` dependency.
