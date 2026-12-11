---
'@simbo/github-actions-report': minor
---

Accept a custom icon in `statusLine()`.

- `statusLine({ icon: '🧪' }, html)` prefixes the content with the given icon,
  for results that none of the statuses fits, such as a dry run.
- The icon is not escaped, like the content.
- Status lines with a status are unchanged.
