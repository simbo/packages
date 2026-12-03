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
  lists them in `skippedPresets`, and the CLI report names them.
- Presets set in the options or the configuration file must still resolve; the
  error now reads "Cannot find the TypeScript configuration … from the
  repository root or a workspace".
