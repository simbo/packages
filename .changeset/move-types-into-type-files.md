---
'@simbo/clirk': patch
'@simbo/find-bin': patch
'@simbo/git-exec': patch
'@simbo/github-actions-octokit': patch
'@simbo/globby-has-matches': patch
'@simbo/monorepo-packages-list-cli': patch
'@simbo/monorepo-utils': patch
'@simbo/vite-plugin-html-minifier': patch
'@simbo/vite-plugin-nunjucks': patch
---

Move types into type files so that they can be imported on their own.

- The package entry points export the same types as before.
- Modules that need only a type import it from its type file with `import type`.
