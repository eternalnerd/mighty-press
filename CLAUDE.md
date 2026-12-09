# CLAUDE.md

WordPress block plugin: tabbed, responsive Inspector settings (Content / Style / Advanced) on top of a design token CSS system, general-purpose and reusable on any site (not tailored to specific sites).

## Before any change

- Read `docs/DESIGN-STANDARD.md`. Code must follow it. If a change needs the standard to change, edit the standard in the same change and bump its version.

## After any change

- Update `TODO.md`: tick or move finished items to **Done** with the date; add newly discovered work.
- Add an entry to `CHANGELOG.md` under `[Unreleased]` for anything user-visible, any attribute/token change (**Breaking**), and any standard edit (**Design standard**).

## Key rules (summary; the standard is authoritative)

- Dynamic blocks (`render.php`); `save()` returns `null` or `InnerBlocks.Content`.
- No hard-coded colors, sizes, or fonts; use tokens (`--mighty-press-*`) with a custom-value escape hatch.
- No cascade layers. Component CSS is `:root .mighty-press-x` (0,2,0), instance CSS is (0,3,0) (standard 7.1). Never style bare elements globally.
- Shared Inspector components in `src/components`; never copy controls between blocks.
- Prefix is `mighty-press` (PHP: `MightyPress\`, `mighty_press_`). Never rename it; full table in standard Section 2.1.
- PHP and JS CSS generators must stay byte-identical: change `includes/Css/Generator.php` and `src/css/generator.js` together, and add a fixture in `tests/fixtures/css/`.

## Commands

- `npm run build` / `npm start`: build blocks and styles (`--webpack-copy-php`)
- `npm test`: JS + PHP generator parity and compiler tests
- `npm run lint:js`, `npm run lint:css`, `npm run lint:php`
- `npm run zip`: installable `mighty-press.zip`
- `npm run guide`: regenerate `docs/design-guide.json` after any token, block, attribute or style map change (`npm test` fails if stale); new blocks, attributes, token categories and colors need descriptions in `scripts/design-guide.cjs`
