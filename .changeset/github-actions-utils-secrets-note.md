---
'@simbo/github-actions-utils': patch
---

Document in the README that `runAction()` logs error messages unredacted, so
actions must register their own secrets with `core.setSecret()`.
