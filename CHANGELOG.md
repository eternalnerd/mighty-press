# Changelog

All notable changes to this plugin are recorded here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).
Sections used: **Added**, **Changed**, **Deprecated**, **Removed**, **Fixed**, **Security**, **Breaking** (attribute or token changes that need a migration), and **Design standard** (edits to [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md)).

## [Unreleased]

### Design standard
- v0.3: plugin is general-purpose, not tailored to specific sites; `base.json` holds neutral defaults and any token can be overridden per site. (2026-11-22)
- v0.2: plugin named MightyPress with prefix `mighty-press`; added naming table (2.1); set Twenty Twenty-Five as target theme, private GitHub hosting with self-updates, bundled `base.json`, and colors-only site overrides as the expected multi-site pattern. (2026-11-22)
- v0.1 draft: goals, platform, dynamic-block architecture, design token model and multi-site overrides, shared attribute schema, Inspector UX rules, CSS cascade layers and naming, code standards, block roadmap. (2026-11-22)

### Added
- Project docs: `docs/DESIGN-STANDARD.md`, `TODO.md`, `CHANGELOG.md`, `README.md`. (2026-11-22)
