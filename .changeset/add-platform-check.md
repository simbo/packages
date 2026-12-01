---
'@simbo/platform-check': major
---

Add package `@simbo/platform-check` to check whether the Node.js and ECMAScript
platform targets of a repository are still current.

- Checks `engines.node` of the root and all workspaces, private ones included,
  against the release lines that Node.js maintains, `@types/node` against the
  lowest of them, and `.nvmrc` against the Active LTS line, using the Node.js
  release schedule.
- Derives the TypeScript sub-libs, `target` and `resolveJsonModule` that the
  lowest supported Node.js version (MDN browser-compat-data) and Baseline Widely
  Available browsers (web-features) support, with `universal` requiring both.
- Compares them with shared presets in both directions and with the
  `tsconfig.json` and `tsconfig.build.json` of every workspace for settings that
  are ahead of its environment.
- Accepts release lines that are dropped early and libs that a workspace
  provides beyond its environment, each with a reason.
- Reports sub-libs and targets of the installed TypeScript that its mapping does
  not cover, and data packages, its own and those of Browserslist, that are
  older than 60 days while a newer version exists.
- Tells for each finding whether to raise, lower, add, remove or update a
  setting.
