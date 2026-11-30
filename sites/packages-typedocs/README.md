# Simbo's Packages — TypeDoc

The TypeDoc pages of the packages in this monorepo, published at
[simbo.de/packages](https://simbo.de/packages/).

The build writes the pages to `dist/` from the sources of the packages that this
site has as `workspace:*` dependencies, so that Turbo builds them first and
Changesets releases a patch of the site with every release of one of them. A
test requires every public package as a dependency, except those without a
TypeScript API that it lists. `index.md` is the start page.

```bash
# build the pages with all packages
pnpm exec turbo run build --filter=packages-typedocs

# serve the pages locally
pnpm --filter=packages-typedocs run serve
```

The site is a private workspace and is never published to npm. Its GitHub
release carries the pages in the tarball under `package/dist/`; the Docs
workflow deploys that tarball to GitHub Pages.

## License

[MIT © Simon Lepel](https://simbo.mit-license.org/2026/)
