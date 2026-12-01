---
'packages-changelog': patch
---

Check the platform targets of the repository with `pnpm run platform-check`.

- `platform-check.config.ts` records that Node.js 22 was dropped before its end
  of life.
- The root uses `platform-check-cli` from its build output, like
  `monorepo-packages-list-cli`.
- The TypeDoc site documents `@simbo/platform-check` and
  `@simbo/platform-check-cli`.
- `MAINTAINING.md` names the check in "Node.js Versions" and "ECMAScript
  Versions".
