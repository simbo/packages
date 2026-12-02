---
'packages-changelog': patch
---

Build the Prettier and CSpell configurations through Turbo and on install.

- `//#check:format` and `//#check:spelling` depend on the builds of
  `@simbo/prettier-config` and `@simbo/cspell-config` in `turbo.json`.
- `check:format`, `fix:format`, and `check:spelling` call Prettier and CSpell
  directly; the `x:prettier` and `x:cspell` scripts are removed.
- `prepare` builds both configurations, so the scripts and the editor
  integrations work right after `pnpm install`.
- `check` runs all repository checks in one Turbo run.
