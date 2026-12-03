---
'@simbo/platform-check': patch
'@simbo/platform-check-cli': patch
---

Respect `droppedNodeLines` in the `.nvmrc` check.

- `.nvmrc` follows the Active LTS release line unless `droppedNodeLines` drops
  it; then it follows the highest supported line with LTS status, Active or
  Maintenance.
- Without an Active LTS line or without such a line, `.nvmrc` is not checked, as
  before without an Active LTS line.
- The finding names the expected line, such as "is not the highest supported LTS
  Node.js 24".
