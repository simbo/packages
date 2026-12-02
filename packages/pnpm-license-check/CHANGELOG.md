# @simbo/pnpm-license-check

## 1.0.1

### Patch Changes

- 15fbb7f: Publish from CI with npm trusted publishing.

  - This release is the first one published by the release workflow, with
    provenance, instead of by hand; the packages themselves are unchanged.

## 1.0.0

### Major Changes

- 824c091: Add package `@simbo/pnpm-license-check` to check the licenses of the
  production dependencies in pnpm workspaces against a list of allowed SPDX
  licenses.

  - Lists the licenses with `pnpm licenses list --json --prod` and one
    `--filter` per filter, fails for filters that match no workspace, and
    validates the output of pnpm 12.
  - Checks every version of every package by its `license` field with
    `spdx-satisfies`: `OR` needs one allowed alternative, `AND` needs all parts,
    and `WITH` needs the exact combination in the list.
  - Treats `Unknown` and licenses that are not valid SPDX expressions, such as
    `UNLICENSED` or `SEE LICENSE IN …`, as violations.
  - Allows packages by name and semver range with a reason, and reports
    exceptions that match no package or only packages with allowed licenses.
  - Returns all violations at once, with the number of package versions per
    license and those without a license.
  - Loads the allowed licenses, filters and exceptions from
    `pnpm-license-check.config.yml` or `.yaml`, or from a given YAML file, with
    `loadConfig()`, so the CLI and other tools read the same configuration.
