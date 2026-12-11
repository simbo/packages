---
'@simbo/git-refs': minor
---

Add the option `tag` to check short tag names like `git tag` does.

- A name such as `v1.2.3` is checked as `refs/tags/<name>`.
- It must neither start with `-` (`leading-dash`) nor be `HEAD` (`head`).
- Combining `tag` with `branch` throws a `TypeError`.
