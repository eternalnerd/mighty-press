# Changelog

All notable changes to this plugin are recorded here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).
Sections used: **Added**, **Changed**, **Deprecated**, **Removed**, **Fixed**, **Security**, **Breaking** (attribute or token changes that need a migration), and **Design standard** (edits to [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md)).

## [Unreleased]

## [0.1.0-alpha.3] - 2026-12-04

### Added
- Layout guides: faint pastel outlines in the editor show each Section (edge and content width), Row and Column as dashed lines, and each Heading, Text and Buttons block as dotted lines, so you can check alignment. On by default; turn them off or on with **Layout guides** in the editor's Options (⋮) menu. Editor only. (2026-12-04)

### Breaking
- `width.content` and `width.wide` tokens now follow the theme's content and wide sizes (Twenty Twenty-Five: 645px / 1340px) instead of fixed 720px / 1200px, which remain as fallbacks. Sites that overrode them keep their values. (2026-12-04)
- Section content now defaults to the content width instead of the wide width, so it lines up with the post title. Existing sections without a content width set get narrower; pick **Wide** in Content width to restore them. (2026-12-04)

### Fixed
- Quick settings pop-up didn't open by itself when WordPress's settings sidebar was open, which it is by default. Now selecting a MightyPress block closes the sidebar and shows the pop-up, and the sidebar comes back when you select another kind of block or click away. Opening the sidebar yourself still turns the pop-up off until you use the cog or close the sidebar. (2026-12-04)

### Design standard
- v0.9: 4.2 widths follow the theme; Section content defaults to `width.content`. (2026-12-04)
- v0.8: added 6.5 Layout guides. (2026-12-04)
- v0.7: 6.4 pop-up takes over from the default sidebar and gives it back. (2026-12-04)

## [0.1.0-alpha.2] - 2026-12-04

### Added
- Quick settings pop-up: selecting a block opens its Content / Style / Advanced settings in a floating panel next to it, so the sidebar isn't needed. Toolbar cog to open or close it, pin to turn auto-open off, "Open in sidebar" to switch. It steps aside while you type and when a sidebar is open. (2026-12-04)
- Playwright editor and front-end tests (`npm run test:e2e`) against a running WordPress: shared library loads once, all blocks register, sidebar tabs, swatch → token attribute + live instance CSS, duplicate → new uniqueId, device switcher, saved post renders instance CSS on the front end, settings page. (2026-11-23)
- `npm run deploy:dev`: builds, uploads and activates the plugin on a dev WordPress through wp-admin, then checks the editor serves the new build. (2026-12-04)

### Fixed
- Spacing under toggles and help text in block settings. (2026-12-04)

### Changed
- Shared Inspector components, hooks and helpers now load once as one editor script (`mighty-press-editor`, `window.mightyPress.editor`) instead of being bundled into every block. Block editor scripts went from ~25 KB to 2–6.5 KB each; editor JS for all eight blocks from ~200 KB to ~58 KB. (2026-11-23)
- `window.mightyPress` token data is now merged into the object instead of replacing it. (2026-11-23)

### Design standard
- v0.6: added 6.4 Quick settings pop-up. (2026-12-04)
- v0.5: blocks import shared editor code only from `@mighty-press/editor` (8.2); added `src/editor/` and `tests/e2e/` to the directory layout; `useMightyBlockProps()` moved to `src/editor/block-props.js`. (2026-11-23)

## [0.1.0-alpha.1] - 2026-11-22

### Added
- Blocks: Section, Row, Column, Advanced Heading, Advanced Text, Buttons, Button, Spacer. All dynamic (server-rendered).
- Block settings sidebar: Content / Style / Advanced tabs, per-device controls linked to the editor preview, token swatches and stepped size sliders with custom values, reset buttons and "changed" dots.
- Design tokens (`tokens/base.json`): colors, fonts, fluid type scale, spacing, radius, shadow, widths, 12 text style presets.
- Token compiler and cached stylesheet in uploads; per-block instance CSS from shared style maps (`schema/blocks/`), with identical PHP and JS generators.
- Settings → MightyPress: override colors, fonts and widths with live preview; edit all overrides as JSON; export, import, reset.
- Visibility per device, HTML anchor, scoped custom CSS.
- Tooling: ESLint, Stylelint, PHPCS (WPCS), node:test + PHP parity tests, GitHub Actions CI, `npm run zip`.

### Security
- Custom values are validated before reaching CSS; unsafe values produce no output.
- `customCss` is stripped on save for users without `unfiltered_html`.
- Settings handlers check `manage_options` and nonces.

### Design standard
- v0.4: replaced cascade layers with a specificity ladder (theme CSS is unlayered and would beat any layer); documented style maps, instance CSS output, directory layout, text style classes, block-local button variables, Row layout presets. (2026-11-22)

### Design standard
- v0.3: plugin is general-purpose, not tailored to specific sites; `base.json` holds neutral defaults and any token can be overridden per site. (2026-11-22)
- v0.2: plugin named MightyPress with prefix `mighty-press`; added naming table (2.1); set Twenty Twenty-Five as target theme, private GitHub hosting with self-updates, bundled `base.json`, and colors-only site overrides as the expected multi-site pattern. (2026-11-22)
- v0.1 draft: goals, platform, dynamic-block architecture, design token model and multi-site overrides, shared attribute schema, Inspector UX rules, CSS cascade layers and naming, code standards, block roadmap. (2026-11-22)

### Added
- Project docs: `docs/DESIGN-STANDARD.md`, `TODO.md`, `CHANGELOG.md`, `README.md`. (2026-11-22)
