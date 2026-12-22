# Changelog

Each section is one release. Its heading names the plugin versions in it, and a merge to `main` releases them.

## mzizi 1.15.0, mzizi-dev 0.6.0 (2026-12-22)

- **Changed:** both plugins carry `@nyuchi/mzizi-skills` 0.29.0 (was 0.28.0).

## mzizi 1.14.0, mzizi-dev 0.5.0 (2026-12-22)

- **Changed:** both plugins carry `@nyuchi/mzizi-skills` 0.28.0 (was 0.27.0).

## mzizi 1.13.0, mzizi-dev 0.4.0 (2026-12-22)

- **Changed:** both plugins carry `@nyuchi/mzizi-skills` 0.27.0 (was 0.26.0).

## mzizi 1.12.0, mzizi-dev 0.3.0 (2026-12-22)

The plugins have a repository of their own. Until now they lived in `mzizi-dev/mzizi-registry`, as `plugin/` (1.11.0) and `plugin-dev/` (0.2.0); [its changelog](https://github.com/mzizi-dev/mzizi-registry/blob/main/CHANGELOG.md) has the earlier history.

- **Changed:** install with `/plugin marketplace add mzizi-dev/mzizi-plugin`. The plugin names, the marketplace name `mzizi` and everything the plugins do are the same.
- **Changed:** both manifests name this repository, and the skills are copied from `@nyuchi/mzizi-skills` 0.26.0 by a workflow here when a new version is published.
- **Added:** `mzizi-dev` has an icon.
