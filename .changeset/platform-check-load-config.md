---
'@simbo/platform-check': minor
---

Load the configuration file of the platform check with `loadConfig()`, so that
tools other than the CLI can read the same `platform-check.config.yml`.

- Add `loadConfig({ cwd, file })`: it searches `platform-check.config.yml` and
  `platform-check.config.yaml` in `cwd`, or loads `file` relative to `cwd`, and
  returns the validated configuration and its path relative to `cwd`. Without a
  file, it returns the defaults.
- Add `configSchema` and `validateConfig()` for the options that a configuration
  file may contain: all options except `workingDir`, `date` and `fetch`.
- Add `ConfigError` with the path of the file for files that are not YAML, do
  not exist, or cannot be parsed or validated.
- Add the types `Config`, `ValidatedConfig`, `LoadConfigOptions`, `LoadedConfig`
  and `ConfigErrorDetails`.
- Add `cosmiconfig` as a dependency.
