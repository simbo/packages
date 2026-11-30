---
'packages-changelog': patch
---

Skip what drafts do not need in the pull request checks, and check pull requests
again when they are ready for review.

- Drafts skip TypeDoc and the check "Base Must Be Released"; the new script
  `preflight:repository:no-docs` runs the repository checks without TypeDoc.
- The Checks workflow now also runs on `ready_for_review`. Before, a draft
  marked as ready without another push was never checked for a changeset.
