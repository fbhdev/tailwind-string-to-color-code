# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.1] - 2026-12-04

### Changed

- Docs only: the README covers `withTheme()` in more detail (separate Tailwind v4 CSS and v3
  config examples, `colorNames()` on a themed instance, a bundler tip) and no longer lists
  `gray-*` as achromatic. No code changes; `dist/` is identical to 0.3.0.

## [0.3.0] - 2026-12-04

### Added

- `withTheme(source)` adds your custom colors to the palette. `source` is either Tailwind v4 CSS
  (every `--color-*` declaration, with `var()` resolved) or a JS config object
  (`theme.colors` / `theme.extend.colors`). Custom values may be `oklch()` or hex; hex colors
  convert to `oklch` and back losslessly.

### Changed

- Palette now tracks **Tailwind CSS v4.3.5** (was v4.3.3). The colors are unchanged.
- Dev tooling only: `vitest` 5.0.4 → 5.1.2.

### Fixed

- `tailwindColor("toString")` (and other `Object.prototype` keys) now throws `Unknown Tailwind
  color` instead of a `TypeError`.

## [0.2.2] - 2026-10-15

### Changed

- Dev tooling only: `vitest` 4.1.9 → 5.0.4 and `typescript` 6.0.3 → 7.0.2. The published
  `dist/` is byte-identical to 0.2.1, so there is no runtime or API change.

## [0.2.1] - 2026-09-03

Supersedes 0.2.0, which was tagged but never published to npm. Everything below is
relative to 0.1.1, the previous release on the registry.

### Changed

- Palette now tracks **Tailwind CSS v4.3.3** (was v4.3.1).
- Achromatic colors return an omitted hue in `oklch` format. `tailwindColor("neutral-500", "oklch")`
  now returns `"oklch(55.6% 0 none)"` instead of `"oklch(55.6% 0 0)"`, matching what Tailwind
  itself emits. Affects `neutral-*`, `zinc-50`, and `mauve-50`. **`hex` and `rgba` output is
  byte-identical to v0.1.1** — only the verbatim `oklch` passthrough changed.

### Fixed

- `tailwindColor()` no longer throws `Bad oklch string` on achromatic colors. Every
  `neutral-*` lookup was broken against Tailwind v4.3.3 because the parser only accepted
  numeric hue channels.

### Security

- Bumped the transitive dev dependencies `nanoid` to 3.3.18 (was 3.3.15) and `postcss` to
  8.5.27 (was 8.5.15), clearing two high-severity advisories. Both reach the project only
  through `vitest`/`vite` and are excluded from the published tarball, so no consumer of
  this package was ever exposed.

## [0.1.1] - 2026-08-19

### Added

- Initial release: convert a Tailwind color name to `hex`, `rgba`, or `oklch`.
