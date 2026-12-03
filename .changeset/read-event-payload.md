---
'@simbo/github-actions-utils': minor
---

Add `readEventPayload()`, `readEventValue()`, and `readEventString()` to read
the event payload of a workflow run without `@actions/github`.

- `readEventPayload(env = process.env)` parses the file at `GITHUB_EVENT_PATH`
  and returns an empty object if it is empty or not set; a file that cannot be
  read, or does not contain a valid JSON object, throws an error that names the
  path.
- `readEventValue(payload, ...path)` follows own keys of objects and indexes of
  arrays, and returns `undefined` for paths through `null`, primitives, missing
  keys, or other properties such as `constructor` or `length`.
- `readEventString(payload, ...path)` returns the value if it is a string, and
  an empty string otherwise.
- New types `EventPayload` and `EventPathSegment`.
