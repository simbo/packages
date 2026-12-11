---
'@simbo/package-archive-cli': patch
---

Make clear that the dry run of `publish` is only a preview before the real
publish.

- Announce the dry run of `pnpm publish` as a preview in which nothing is
  published yet, and end it with `Preview done; nothing has been published yet.`
- Ask `Publish <name>@<version> to <registry> for real? [y/N]`, with the
  `--registry` value or `the registry shown above`.
- Name the same registry in the success message, and hint that the registry may
  take a few minutes to show the new version.
- Show the `--registry` value without user name and password.
- Describe the preview in the help.
