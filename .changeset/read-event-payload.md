---
'@simbo/github-actions-utils': minor
---

Add `readEventPayload()`, `readEventValue()`, and `readEventString()` to read
the event payload of a workflow run without `@actions/github`.

- `readEventPayload(env = process.env)` parses the file at `GITHUB_EVENT_PATH`
  and returns an empty object if it is empty or not set; a file that cannot be
  read, is not valid JSON, or does not contain a JSON object throws an error
  that names the path.
- `readEventValue(payload, ...path)` follows object keys and array indexes,
  reads only own properties, and returns `undefined` for paths through `null`,
  primitives, or missing keys.
- `readEventString(payload, ...path)` returns the value if it is a string, and
  an empty string otherwise.
- New types `EventPayload`, `EventPathSegment`, and `Environment`.
