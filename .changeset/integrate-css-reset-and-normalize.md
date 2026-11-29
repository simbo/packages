---
'packages-changelog': patch
---

Integrate the `css-reset-and-normalize` workspace into the repository tooling.

- Ignore its build output `css/` and `scss/` in Git and Prettier.
- Add the name of the modern-normalize author to the CSpell words.
- Exclude it from TypeDoc and the documentation links of the packages list.
- Deny the optional build script of `@parcel/watcher`, a dependency of `sass`,
  in `allowBuilds`.
