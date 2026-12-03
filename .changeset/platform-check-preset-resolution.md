---
'@simbo/platform-check': minor
'@simbo/platform-check-cli': patch
---

Resolve presets from the workspaces and skip default presets that nothing
resolves.

- Presets given as package specifiers resolve from the repository root, else
  from the first workspace that resolves them, such as when only the workspaces
  depend on `@simbo/tsconfig`.
- Default presets that nothing resolves no longer fail the check; the result
  lists them in `skippedPresets`, and the CLI report names them. Presets count
  as the defaults when they equal `DEFAULT_PRESETS`, so this also applies to
  configurations from `loadConfig()` and to the CLI.
- A preset does not resolve if its file or package is missing; a package without
  the configuration still fails the check.
- Other presets set in the options or the configuration file must resolve; the
  error now reads "Cannot find the TypeScript configuration … from the
  repository root or a workspace".
