---
'@simbo/git-fixture': patch
---

Check whether paths stay inside the repository with `is-path-inside`.

- New dependency `is-path-inside` (^4.0.0) replaces the own check; behavior
  unchanged.
- A test covers directories whose names start with two dots, such as
  `..config/`.
