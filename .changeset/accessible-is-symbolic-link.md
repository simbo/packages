---
'@simbo/accessible': minor
---

Add `isSymbolicLink()` to detect symbolic links without following them.

- It is `true` for links to files and directories and for broken links.
- It is `false` for missing paths and for anything that is not a link.
- The README notes that all other checks follow symbolic links.
