# Avatar for the Web

The avatar in sizes and formats for websites. Every size is made from its own
export, so its lines suit that size.

| Crop   | Sizes                 | Files                                             |
| ------ | --------------------- | ------------------------------------------------- |
| Square | 128, 256, 512, 1024px | `simbo-avatar-<SIZE>.avif`, `.webp`, `.png`       |
| Round  | 128, 256, 512, 1024px | `simbo-avatar-round-<SIZE>.avif`, `.webp`, `.png` |

AVIF is the smallest, WebP works in every current browser, and PNG is the
fallback. The round files are transparent outside the circle.

## Fixed Size

For an avatar shown at one size, such as 64 × 64px in a header, offer two and
four times the size for high-density screens:

```html
<picture>
  <source
    type="image/avif"
    srcset="simbo-avatar-round-128.avif 2x, simbo-avatar-round-256.avif 4x"
  />
  <source
    type="image/webp"
    srcset="simbo-avatar-round-128.webp 2x, simbo-avatar-round-256.webp 4x"
  />
  <img
    src="simbo-avatar-round-128.png"
    srcset="simbo-avatar-round-128.png 2x, simbo-avatar-round-256.png 4x"
    width="64"
    height="64"
    alt="Simon Lepel"
  />
</picture>
```

## Responsive Size

For an avatar whose size follows the layout, list the widths and tell the
browser how wide the image is shown:

```html
<picture>
  <source
    type="image/avif"
    srcset="
      simbo-avatar-256.avif   256w,
      simbo-avatar-512.avif   512w,
      simbo-avatar-1024.avif 1024w
    "
    sizes="(min-width: 48em) 320px, 50vw"
  />
  <source
    type="image/webp"
    srcset="
      simbo-avatar-256.webp   256w,
      simbo-avatar-512.webp   512w,
      simbo-avatar-1024.webp 1024w
    "
    sizes="(min-width: 48em) 320px, 50vw"
  />
  <img
    src="simbo-avatar-512.png"
    srcset="
      simbo-avatar-256.png   256w,
      simbo-avatar-512.png   512w,
      simbo-avatar-1024.png 1024w
    "
    sizes="(min-width: 48em) 320px, 50vw"
    width="512"
    height="512"
    alt="Simon Lepel"
    loading="lazy"
    decoding="async"
  />
</picture>
```

## Notes

- Always set `width` and `height`, so the page does not shift while the image
  loads. CSS can still scale it, for example with `height: auto`.

- Use the round files where the page shows a circle. The square files with
  `border-radius: 50%` work as well, but cut the smoothed edge of the circle.

- Use `loading="lazy"` for avatars below the fold, never for the one in the
  header.

- Write the `alt` text for the page: the name where the avatar stands for the
  person, empty (`alt=""`) where the name is already written next to it.

- Follow the rules of the [avatar](../../docs/avatar.md) and the
  [brand usage policy](../../BRAND-USAGE.md).
