# MightyPress

A personal Gutenberg block plugin with tabbed, responsive block settings (Content / Style / Advanced sidebar, per-device controls), driven by a shared design token system. It standardizes styling across multiple sites without a paid page builder.

## Project docs

| Doc | Purpose |
|---|---|
| [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md) | The rules: architecture, tokens, attribute schema, editor UX, CSS and code standards |
| [TODO.md](TODO.md) | Open decisions and the phased task list |
| [CHANGELOG.md](CHANGELOG.md) | Every notable change, including edits to the design standard |

## Status

**0.1.0-alpha.3.** Foundation blocks, the token system, the settings page, the quick settings pop-up and layout guides work and were tested on WordPress 7.1 with Twenty Twenty-Five. Not yet used on a real site.

## Install

1. Download `mighty-press.zip` from the latest CI run or release (or build it, below).
2. In WordPress: **Plugins → Add New → Upload Plugin**, then activate.
3. Set this site's colors and fonts under **Settings → MightyPress**.
4. In the editor, find the blocks under the **MightyPress** category. Click a block to open its settings in a pop-up next to it (or use the sidebar).

Requires WordPress 6.6+ and PHP 8.1+.

## Develop

```bash
npm install
composer install
npm start        # watch build
npm test         # PHP/JS generator parity + compiler tests
npm run test:e2e # Playwright editor + front-end tests (needs a running site, below)
npm run lint:js && npm run lint:css && npm run lint:php
npm run zip      # installable mighty-press.zip
npm run deploy:dev # build, zip, upload to a dev site, activate, verify
```

Local WordPress: any install works. Symlink this folder into `wp-content/plugins/mighty-press`. The alpha was tested with WordPress + the SQLite Database Integration plugin served by `php -S`, kept in the git-ignored `.wp-dev/` folder.

The e2e tests read `WP_BASE_URL` (default `http://127.0.0.1:8899`), `WP_USERNAME` / `WP_PASSWORD` (default `admin` and `.wp-dev/admin-password.txt`), and optionally `PLAYWRIGHT_CHROMIUM_PATH` to use an already-installed browser. They publish test posts on that site, so point them at a dev site only.

`npm run deploy:dev` builds and zips the plugin, then uploads it through **Plugins → Add New → Upload** with Playwright (the REST API can't install plugin zips). If the plugin is already installed it replaces that copy, activates it if needed, and checks that the editor serves the new `build/editor.js`. It reads `WP_BASE_URL`, `WP_USERNAME` and `WP_PASSWORD` from the environment or from git-ignored `.wp-dev/remote.env` (`KEY=value` lines).

## How styling works (short version)

- **Tokens** (`tokens/base.json` + site overrides) become `--mighty-press-*` CSS variables.
- **Style maps** (`schema/blocks/*.json`) say which block setting becomes which CSS property.
- PHP renders that CSS on the front end, and identical JS renders it live in the editor.

Details are in the [design standard](docs/DESIGN-STANDARD.md).
