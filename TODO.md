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

## Phase 0: Setup

- [ ] **P1** Create the private GitHub repo and push
- [ ] **P1** `git init`, add `.gitignore` (`node_modules/`, `build/`, `vendor/`)
- [ ] **P1** Local WordPress dev environment (`@wordpress/env` with Docker, or LocalWP)
- [ ] **P1** Scaffold plugin: bootstrap file, `package.json` with `@wordpress/scripts`, `composer.json` with PSR-4 autoload
- [ ] **P1** Linting: ESLint, Stylelint, PHPCS (WPCS), Prettier
- [ ] **P2** GitHub Actions: lint and build on push
- [ ] **P2** Release script that builds a clean installable `.zip`

## Phase 1: Foundation

### Token system
- [ ] **P1** Write `src/tokens/base.json` and its JSON schema
- [ ] **P1** PHP token compiler: base + site override → CSS custom properties file in `uploads/`, cache-busted by hash
- [ ] **P1** Fluid type scale with `clamp()`
- [ ] **P1** Named text style presets (Display, H1–H6, Lead, Body, Small, Eyebrow, Button)
- [ ] **P1** Load token CSS in both the front end and the editor iframe
- [ ] **P2** Settings page for site overrides, with live preview
- [ ] **P2** Export/import site overrides as JSON
- [ ] **P3** Contrast check on save (WCAG AA)

### Shared editor components
- [ ] **P1** `InspectorTabs` (Content / Style / Advanced)
- [ ] **P1** `ResponsiveControl` with device switcher linked to editor preview
- [ ] **P1** `TokenColorPicker`
- [ ] **P1** `TokenSizeControl` (stepped token slider + custom unit input)
- [ ] **P1** `BoxControl` (padding, margin, radius; linked/unlinked)
- [ ] **P1** `TypographyControl` (preset + per-property overrides)
- [ ] **P1** `ResetButton` and the "changed from default" dot
- [ ] **P2** `BackgroundControl` (color, gradient, image, overlay)
- [ ] **P2** `BorderControl`

### CSS engine
- [ ] **P1** `uniqueId` hook (assign on insert, regenerate on duplicate)
- [ ] **P1** Shared attribute schema (Section 5 of the standard) as one source both generators read
- [ ] **P1** PHP instance-CSS generator, collected during render and printed once
- [ ] **P1** JS instance-CSS generator for the editor preview
- [ ] **P1** Shared test fixtures that prove PHP and JS output match
- [ ] **P1** Cascade layer stylesheet skeleton (`mighty-press.tokens` … `mighty-press.instance`)

### Phase 1 blocks
- [ ] **P1** Section
- [ ] **P1** Row / Columns
- [ ] **P1** Advanced Heading
- [ ] **P1** Advanced Text
- [ ] **P1** Button / Button Group
- [ ] **P2** Spacer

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
