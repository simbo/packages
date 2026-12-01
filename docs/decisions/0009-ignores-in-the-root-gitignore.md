# 0009: Ignores in the Root `.gitignore`

- **Status:** accepted
- **Date:** 2026-11-30

## Context

Prettier runs once from the root and reads only the `.gitignore` and
`.prettierignore` in the root, not the ignore files in workspaces. CSpell checks
only Markdown and text files and skips `dist/` by its shared configuration. A
`.gitignore` in a workspace would keep its files out of Git, but Prettier would
still check them.

## Decision

Build output and other generated files are ignored in the root `.gitignore`.
`dist/` covers every workspace; output in other folders gets an anchored entry.
`.prettierignore` holds only tracked files that Prettier must not touch, and
`cspell.yml` only Markdown that CSpell must skip.

## Alternatives

- A `.gitignore` per workspace: Prettier ignores it, so the same entry would be
  needed in `.prettierignore` as well.
- Run Prettier per workspace: more configuration for every workspace and no
  check of the root files in the same run.

## Consequences

The root `.gitignore` names the few workspaces with output outside `dist/`, such
as [`css-reset-and-normalize`](0010-css-reset-and-normalize-keeps-its-paths.md).
