---
'@simbo/accessible': patch
'@simbo/browserslist-config': patch
'@simbo/call-prettier': patch
'@simbo/changesets-utils': patch
'@simbo/cli-output': patch
'@simbo/clirk': patch
'@simbo/commitlint-config': patch
'@simbo/cspell-config': patch
'@simbo/cspell-dictionaries': patch
'@simbo/eslint-config': patch
'@simbo/exec-file': patch
'@simbo/find-bin': patch
'@simbo/find-git-repository-root': patch
'@simbo/find-up-package': patch
'@simbo/git-changes': patch
'@simbo/git-exec': patch
'@simbo/git-fixture': patch
'@simbo/github-actions-octokit': patch
'@simbo/github-actions-utils': patch
'@simbo/globby-has-matches': patch
'@simbo/graceful-exit': patch
'@simbo/is-git-repository-root': patch
'@simbo/monorepo-packages-list-cli': patch
'@simbo/monorepo-packages-list': patch
'@simbo/monorepo-utils': patch
'@simbo/package-json': patch
'@simbo/platform-check-cli': patch
'@simbo/platform-check': patch
'@simbo/pnpm-license-check-cli': patch
'@simbo/pnpm-license-check': patch
'@simbo/prettier-config': patch
'@simbo/rollup-github-actions-config': patch
'@simbo/tsconfig': patch
'@simbo/vite-plugin-html-minifier': patch
'@simbo/vite-plugin-nunjucks': patch
'@simbo/yaml-config': patch
---

Declare `sideEffects`, so that bundlers can drop the modules of the package that
are not used, also for packages that run in Node.js.

- Libraries and configurations declare `sideEffects: false`; none of their
  modules changes global state when it is imported.
- CLIs list their executable, `./dist/cli.js`, which runs the CLI when it is
  loaded.
