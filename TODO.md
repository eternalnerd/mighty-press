# TODO

> Working list for the plugin. Move items to **Done** with the date when finished, and log anything user-visible in [CHANGELOG.md](CHANGELOG.md).
> The rules everything follows are in [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md).

Legend: `[ ]` to do · `[~]` in progress · `[x]` done · **P1** must have · **P2** should have · **P3** nice to have

---

## Decisions

| ID | Question | Decision | Decided |
|---|---|---|---|
| D-1 | Plugin name and code prefix | **MightyPress**, prefix `mighty-press` (PHP `MightyPress\` / `mighty_press_`) | 2026-11-22 |
| D-2 | Tailor to specific sites? | No. The plugin is general-purpose; every site-specific value is a token override set in that site's settings. | 2026-11-22 |
| D-3 | Theme | Twenty Twenty-Five | 2026-11-22 |
| D-4 | Where shared `base.json` lives | Bundled in the plugin; rolled out by plugin update | 2026-11-22 |
| D-5 | Code hosting | Private GitHub repo; sites self-update from its releases | 2026-11-22 |
| D-6 | Where do site-specific features go (e.g. a radio station's schedule, now playing, stream player)? | Not in this plugin. They live in companion plugins built on the public extension API (Phase 3). MightyPress gets only the general features those need. | 2026-12-10 |

---

## Phase 0: Setup ✅ (0.1.0-alpha.1)

- [x] **P1** Create the private GitHub repo and push
- [x] **P1** `git init`, `.gitignore`
- [x] **P1** Local WordPress dev environment. Docker isn't available on the dev box, so it's WordPress + SQLite + `php -S` in git-ignored `.wp-dev/` (see README)
- [x] **P1** Scaffold: bootstrap file, `@wordpress/scripts`, own PSR-4 autoloader (no Composer at runtime)
- [x] **P1** Linting: ESLint, Stylelint, PHPCS (WPCS), Prettier, all clean
- [x] **P2** GitHub Actions: lint, test, build and zip on push
- [x] **P2** `npm run zip` builds a clean installable `mighty-press.zip`
- [ ] **P3** Commit a reproducible dev-site setup script (download WP + SQLite, write wp-config, install)

## Phase 1: Foundation ✅ (0.1.0-alpha.1)

### Token system
- [x] **P1** `tokens/base.json` (neutral defaults)
- [x] **P1** PHP token compiler → `uploads/mighty-press/tokens-{hash}.css`, inline fallback
- [x] **P1** Fluid type scale with `clamp()` (360–1280px)
- [x] **P1** Named text style presets as variables + classes
- [x] **P1** Token CSS on the front end and in the editor iframe
- [x] **P2** Settings page for site overrides, with live preview
- [x] **P2** Export/import site overrides as JSON; reset to base
- [~] **P2** JSON schema for `base.json` and the override JSON (editor autocomplete, validation messages). The override schema exists in `docs/design-guide.json` (`definitions.tokenOverrides`); still to do: a standalone schema file and validation messages on the settings page
- [ ] **P3** Contrast check on save (WCAG AA)

### Shared editor components
- [x] **P1** `InspectorTabs` (Content / Style / Advanced, remembers last tab)
- [x] **P1** `ResponsiveField` with device switcher linked to editor preview; shows inherited values
- [x] **P1** `TokenColorPicker`
- [x] **P1** `TokenSizeControl` (stepped token slider + custom unit input)
- [x] **P1** `BoxControl` (padding, margin, radius; linked/unlinked)
- [x] **P1** `TypographyPanel` (preset + per-property overrides)
- [x] **P1** Reset button and "changed from default" dot (`ControlHeader`)
- [x] **P2** `BackgroundPanel` (color, image, position/size/repeat, overlay)
- [x] **P2** `BorderPanel` (width, style, color, radius, shadow)
- [x] **P1** Pop-up settings editor: clicking a block opens its settings (Content / Style / Advanced) in a floating panel next to it, so the sidebar isn't needed
- [x] **P2** Gradients in `BackgroundPanel` (Section, 2026-12-09)

### CSS engine
- [x] **P1** `uniqueId` hook (assign on insert, regenerate on duplicate)
- [x] **P1** Style maps in `schema/blocks/*.json`, read by both generators
- [x] **P1** PHP instance-CSS generator, collected during render and printed once
- [x] **P1** JS instance-CSS generator, injected into the editor iframe head
- [x] **P1** Shared fixtures proving PHP and JS output match (13 fixtures + compiler tests)
- [x] **P1** ~~Cascade layer skeleton~~ → replaced by the specificity ladder (standard 7.1)

### Phase 1 blocks
- [x] **P1** Section
- [x] **P1** Row + Column (per-device layout presets)
- [x] **P1** Advanced Heading
- [x] **P1** Advanced Text
- [x] **P1** Buttons + Button (fill / outline / text)
- [x] **P2** Spacer

### Found during alpha 1
- [ ] **P3** Quick settings: let the user drag the pop-up, and remember a preferred side
- [ ] **P2** Text toolbar: highlight (background) color and link for selected words
- [ ] **P2** Layout guides: optionally shade padding and grid gaps, and label boxes on hover
- [ ] **P2** Quick settings pop-up on full-width blocks (Section) sits over the block's right edge; consider anchoring to the inner content box
- [x] **P2** Each block bundles the shared components (~20–28 KB each). Move components into one shared editor script that blocks depend on.
- [x] **P2** Automated editor tests (Playwright), `npm run test:e2e`
- [ ] **P2** Run the e2e tests in CI. Either spin up WordPress in the job (`wp-env` or the WP + SQLite script), or point at the hosted dev site with its login as repository secrets (it has to receive the new build first).
- [x] **P2** Hosted dev site (WP 7.1.5, Twenty Twenty-Five): MightyPress installed from the zip, e2e suite passes there (2026-12-03)
- [x] **P3** One-command deploy to the dev site: `npm run deploy:dev` (2026-12-04)
- [ ] **P3** Dev site: let the Authorization header through to PHP (`CGIPassAuthorization On`) so application-password REST calls work
- [ ] **P3** E2E coverage still missing: front end at 3 widths (responsive CSS), settings save/export/import/reset flows, visibility per device
- [ ] **P3** E2E runs publish test posts into the dev site; add cleanup (or a throwaway site per run)
- [ ] **P3** Block transforms (core Heading/Paragraph/Buttons ↔ MightyPress)

## Roadmap from here

Driven by the first full-site migration (a theme with three style variants, dark mode, dynamic content and site-specific data). Everything here is general-purpose (D-2); site-specific features go in companion plugins (D-6). Each phase can ship on its own, and a site keeps its old theme until each part is replaced. Phases are in build order.

## Phase 2: Theming foundation

Goal: a theme's whole look can be expressed in MightyPress tokens.

- [ ] **P1** Style presets: save several complete token sets (colors, fonts, text styles, radii…) on one site and switch between them (replaces a theme's style-variant picker)
- [ ] **P1** Dark mode tokens: an optional dark value per token, compiled under one dark-mode selector, plus a tiny inline `<head>` script that applies the saved or system choice before first paint (no flash)
- [ ] **P1** Section color schemes: a section can switch to an inverse (or named) scheme so everything inside it swaps colors. Same mechanism as dark mode: a class that re-declares the color variables
- [ ] **P1** Theme defaults layer: token order becomes plugin base → theme → site override, so a theme ships its look without an import step on every site (decide how a theme provides it: a file it registers, or a filter)
- [ ] **P1** Font loading: upload or self-host web fonts and generate the `@font-face` rules when `font.*` names them
- [ ] **P1** Sync tokens into the site's global styles (theme.json palette, gradients, font sizes, fonts, spacing; links, focus rings, page background and text), so core blocks inside sections match
- [ ] **P2** Derived colors: tints, shades and transparency from a base token ("accent at 16%"). Token values already accept `color-mix(in srgb, var(--mighty-press-color-accent) 16%, transparent)`; what's missing is a control in the color picker and on the settings page
- [ ] **P2** Saved block styles: reusable named styles per block ("Card", "Ghost button") that update everywhere when changed; instance settings still override them (replaces `is-style-*` variations)
- [ ] **P3** Contrast check on save (WCAG AA), covering dark values and schemes

## Phase 3: Extension API and dynamic content

Goal: other plugins can add blocks and data sources that work like MightyPress's own.

- [ ] **P1** Public extension API: other plugins register blocks that use MightyPress's style maps, both CSS generators, shared Inspector panels and tabs, tokens and block category. Document it in the standard and keep it stable (semver)
- [ ] **P1** Block bindings: Heading, Text, Button and Image take values from post meta, site options or custom sources through WordPress's Block Bindings API (check which WordPress version allows bindings on non-core blocks; dynamic blocks can also resolve them in `render.php`)
- [ ] **P1** Query loop: filter by post type, meta, date and "featured", sort by a meta field, limit; each item laid out with MightyPress blocks
- [ ] **P1** Custom HTML attributes (`data-*`, `aria-*`) in the Advanced tab, allow-listed and escaped, so scripts can hook into blocks
- [ ] **P2** Conditional visibility: show only if an option is on, within a date range, or for a given style preset
- [ ] **P2** Custom binding sources and query filters that add-ons can register
- [ ] **P2** Button: icon, link popover in the block toolbar (today the URL is in the sidebar), small size

## Phase 4: Content blocks

- [ ] **P1** Image: aspect ratio, radius, caption, glow / drop-shadow filter
- [ ] **P2** Card
- [ ] **P2** Icon and Icon List (bundle a free icon set, SVG inline)
- [ ] **P2** Slider / carousel: slides as nested blocks, autoplay, arrows and dots, pause on hover, respects reduced motion
- [ ] **P2** Tabs
- [ ] **P2** Accordion
- [ ] **P2** Progress / goal meter (value, max, label)
- [ ] **P3** Marquee / ticker (respects reduced motion)
- [ ] **P3** Live / pulse indicator (dot, equalizer bars)
- [ ] **P3** Testimonial

## Phase 5: Site Editor and site parts

Goal: header, footer and templates are built and edited in the Site Editor (the theme itself must become a block theme; that's theme work).

- [ ] **P1** Tested Site Editor support: template parts, instance CSS inside templates, quick settings pop-up there (only tested in the post editor so far)
- [ ] **P2** Section sticky / overlay options: sticky position, backdrop blur, transparent over the next section (hero)
- [ ] **P2** Brand block: logo, site title and tagline, optional glow
- [ ] **P2** Navigation: styling for the core Navigation block, or a MightyPress nav block with a mobile drawer
- [ ] **P2** Dark mode toggle block (needs Phase 2 dark mode)
- [ ] **P2** Pattern library (hero, feature grid, CTA band, FAQ)

## Phase 6: Effects

- [ ] **P2** Background panel (gradient, image, overlay, texture) on Row and Column too (only Section has it today)
- [ ] **P2** Upload your own tiling texture or SVG background (today: the five built-in patterns, or a background image set to Repeat)
- [ ] **P3** Section shape dividers (top and bottom)
- [ ] **P3** Background effect layers: radial glows, animated light beams, particles. CSS-only animation, off under `prefers-reduced-motion`, plus a site-wide switch to turn animation off
- [ ] **P3** Hover effects (lift, glow, scale) and entrance animations, same motion rules
- [ ] **P3** Fixed background: optional gentle parallax instead of fully fixed, and a fallback that works on iOS

## Phase 7: Rollout

- [ ] **P1** Install on a first real site, collect issues
- [ ] **P1** Install on further sites using only token overrides (no code changes)
- [ ] **P2** Self-hosted update checker (from the private GitHub releases)

---

## Done

- [x] 2026-11-22: Wrote design standard v0.1, TODO, and CHANGELOG
- [x] 2026-11-22: Settled decisions D-1 to D-5; standard updated to v0.2
- [x] 2026-11-22: Made the standard site-agnostic (v0.3)
- [x] 2026-11-22: **0.1.0-alpha.1**: Phase 0 and Phase 1 complete; standard v0.4
- [x] 2026-11-23: Shared editor library (`mighty-press-editor`); blocks ~25 KB → 2–6.5 KB; Playwright e2e suite; standard v0.5
- [x] 2026-12-03: Hosted dev site set up; plugin installed, e2e suite passes there
- [x] 2026-12-04: `npm run deploy:dev`
- [x] 2026-12-04: Quick settings pop-up (standard v0.6)
- [x] 2026-12-04: **0.1.0-alpha.2**: shared editor library, e2e suite, deploy:dev, quick settings pop-up
- [x] 2026-12-04: Pop-up now opens with WordPress's default sidebar open (standard v0.7)
- [x] 2026-12-04: Layout guides in the editor (standard v0.8)
- [x] 2026-12-04: Width tokens follow the theme; sections default to the content width and line up with the post title (standard v0.9)
- [x] 2026-12-09: **0.1.0-alpha.4**: section gradients, textures and fixed backgrounds, extra-large text, text selection toolbar, pop-up look, WordPress 7.2 support, design guide; tags publish a GitHub Release with the zip
- [x] 2026-12-04: **0.1.0-alpha.3**: pop-up opens with the default sidebar, layout guides, theme-aligned widths
- [x] 2026-12-04: Text selection toolbar: bold / italic / underline / strike / token or custom color on selected words (standard v0.10)
- [x] 2026-12-05: Quick settings pop-up has its own look (accent frame, option C); standard v0.11
- [x] 2026-12-09: Section gradients (palette tokens + custom editor, layered over the image), textures (dots, grid, lines, crosshatch, grain), fixed background image, type sizes 6xl–9xl, Display large / extra large, size picker in the text toolbar (standard v0.12)
- [x] 2026-12-09: Machine-readable design guide for theme migrations (`docs/design-guide.json`, `npm run guide`, drift test) (standard v0.14)
- [x] 2026-12-10: Roadmap rebuilt from the first full-site migration's needs: Phases 2–7, decision D-6 (site-specific features go in companion plugins) (standard v0.15)
- [x] 2026-12-09: WordPress 7.2 support: Layout guides menu item (View › Panels, single check mark), e2e tests work on 7.1 and 7.2; local test site now runs 7.2 (standard v0.13)
