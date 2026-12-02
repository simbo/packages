---
'packages-changelog': patch
---

Remove the ineffective `allowDefaultProject` option from the ESLint
configurations of the repository root and the packages.

- The configurations use `parserOptions.project`, and typescript-eslint reads
  `allowDefaultProject` only inside `parserOptions.projectService`, so the
  option was silently ignored.
- Linting does not change: every linted JavaScript file is already part of the
  TypeScript program through the `include` of its `tsconfig.json`, or is
  ignored.
