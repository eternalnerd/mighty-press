# Changelog

All notable changes to this plugin are recorded here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).
Sections used: **Added**, **Changed**, **Deprecated**, **Removed**, **Fixed**, **Security**, **Breaking** (attribute or token changes that need a migration), and **Design standard** (edits to [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md)).

## [Unreleased]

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
