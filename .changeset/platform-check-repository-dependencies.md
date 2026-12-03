---
'@simbo/platform-check': minor
---

Load TypeScript and the data packages on use, optionally from the repository
root, so that the library can be bundled.

- Add the option `dependencies`: `'own'` (default) loads `typescript`,
  `web-features` and `@mdn/browser-compat-data` of the library as before,
  `'repository'` loads those that the repository root resolves.
- Load all three only through `import()` of the `main` entry of the package
  found in the `node_modules` folders, never by a static import, so that a
  bundler does not include them; with `'repository'`, the check does not read
  the location of the library.
- In `'repository'` mode, data findings name the repository as the dependent,
  with the range from its `dependencies` or `devDependencies`.
- Add `MissingDependencyError` for a package that cannot be found and
  `UnsupportedDependencyError` for a repository version outside `typescript` 6,
  `web-features` 3 or `@mdn/browser-compat-data` 8; both name the package, the
  supported range and the directory, and say what to install.
- Add `typescript.path` to the result: the directory that TypeScript was loaded
  from.
- `dependencies` is not a configuration file option.

With `'repository'`, the repository root must depend on these three packages;
otherwise the check throws one of the new errors.
