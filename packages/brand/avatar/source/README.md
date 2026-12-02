# Build of the Avatar

The avatar files in [`avatar/`](../) and [`avatar/icons/`](../icons/) and the
web versions in [`avatar/web/`](../web/) are built from the exports in
[`exports`](exports/). They are copies of the exports that the build needs; how
the avatar and its exports are made is in the
[sources of the avatar](https://github.com/simbo/brand-sources/blob/main/avatar/source/README.md)
in the archived repository `simbo/brand-sources`.

The guide for using the avatar is [`docs/avatar.md`](../../docs/avatar.md).

## Building

Copy the exports that the build needs from `05_png-exports` in
`simbo/brand-sources` to [`exports`](exports/), then run:

```sh
pnpm run generate:avatar
```

[`build.ts`](../../src/avatar/build.ts) checks the exports and builds the files
from them:

| File                                    | From the export                |
| --------------------------------------- | ------------------------------ |
| `simbo-avatar.png`                      | `simbo-avatar-512.png`         |
| `simbo-avatar-round.png`                | `simbo-avatar-round-512.png`   |
| `simbo-avatar-large.png`                | `simbo-avatar-2048.png`        |
| `simbo-avatar-large-round.png`          | `simbo-avatar-round-2048.png`  |
| `icons/apple-touch-icon.png`            | `simbo-avatar-180.png`, as RGB |
| `icons/favicon.png`                     | `simbo-avatar-round-64.png`    |
| `icons/favicon.ico`                     | `simbo-avatar-round-32.png`    |
| `web/*.avif`, `web/*.webp`, `web/*.png` | The exports of 128 to 1024px   |

The web versions are made with `sharp`. Encoders differ between platforms, so
[`web/manifest.json`](../web/manifest.json) records the hash of the export each
version was made from. A version is made again only when its export or its
encoder settings changed, or when it is missing.

## Checks

The build stops without building any file when an export is missing, has
metadata, is not true color, not sRGB, not of its size, or has a wrong edge. The
exports may change only with the owner's consent, so the build reports metadata
instead of removing it.

A wrong edge is a square export that is not opaque or not C44 along its top
edge, or a round export that is not transparent along its edges. The round
export of 32px is exempt.
