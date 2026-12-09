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
- [ ] **P2** JSON schema for `base.json` and the override JSON (editor autocomplete, validation messages)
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
- [ ] **P2** Gradients in `BackgroundPanel`
- [ ] **P2** Link popover in the button toolbar (today the URL is in the sidebar)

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
- [ ] **P2** Section texture: upload your own tiling texture image (today: the five built-in patterns, or a background image set to Repeat)
- [ ] **P2** Gradient overlay and texture for Columns too (only Section has the Background panel today)
- [ ] **P3** Fixed background: optional gentle parallax instead of fully fixed, and a fallback that works on iOS
- [ ] **P2** Layout guides: optionally shade padding and grid gaps, and label boxes on hover
- [ ] **P2** Quick settings pop-up on full-width blocks (Section) sits over the block's right edge; consider anchoring to the inner content box
- [ ] **P3** Quick settings: check in the site editor (only tested in the post editor)
- [x] **P2** Each block bundles the shared components (~20–28 KB each). Move components into one shared editor script that blocks depend on.
- [x] **P2** Automated editor tests (Playwright), `npm run test:e2e`
- [ ] **P2** Run the e2e tests in CI. Either spin up WordPress in the job (`wp-env` or the WP + SQLite script), or point at the hosted dev site with its login as repository secrets (it has to receive the new build first).
- [x] **P2** Hosted dev site (WP 7.1.5, Twenty Twenty-Five): MightyPress installed from the zip, e2e suite passes there (2026-12-03)
- [x] **P3** One-command deploy to the dev site: `npm run deploy:dev` (2026-12-04)
- [ ] **P3** Dev site: let the Authorization header through to PHP (`CGIPassAuthorization On`) so application-password REST calls work
- [ ] **P3** E2E coverage still missing: front end at 3 widths (responsive CSS), settings save/export/import/reset flows, visibility per device
- [ ] **P3** E2E runs publish test posts into the dev site; add cleanup (or a throwaway site per run)
- [ ] **P2** Load web fonts (e.g. self-hosted Google Fonts) when a site overrides `font.*`
- [ ] **P3** Register tokens as the editor's color palette so core blocks can use them too
- [ ] **P3** Block transforms (core Heading/Paragraph/Buttons ↔ MightyPress)

## Phase 2: Content blocks
- [ ] **P2** Image
- [ ] **P2** Icon (bundle a free icon set, SVG inline)
- [ ] **P2** Icon List
- [ ] **P2** Card
- [ ] **P3** Testimonial

## Phase 3: Interactive blocks
- [ ] **P2** Accordion
- [ ] **P2** Tabs
- [ ] **P3** Slider

## Phase 4: Site parts & rollout
- [ ] **P2** Pattern library (hero, feature grid, CTA band, FAQ)
- [ ] **P3** Header and footer helpers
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
- [x] 2026-12-09: WordPress 7.2 support: Layout guides menu item (View › Panels, single check mark), e2e tests work on 7.1 and 7.2; local test site now runs 7.2 (standard v0.13)
