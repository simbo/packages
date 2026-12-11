---
'@simbo/git-refs': minor
---

Add the option `tag` to check short tag names like `git tag` does.

- A name such as `v1.2.3` is checked as `refs/tags/<name>`.
- It must neither start with `-` (`leading-dash`) nor be `HEAD` (`head`).
- `RefNameOptions` is now a union of `BranchRefNameOptions` and
  `TagRefNameOptions`, so the types do not allow `branch` and `tag` together;
  combining them at runtime throws a `TypeError`.
