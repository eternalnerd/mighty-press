# Design Standard

> The rulebook for this plugin. Every block, setting, and stylesheet follows it.
> If code and this document disagree, fix one of them in the same change and log it in [CHANGELOG.md](../CHANGELOG.md).

- **Status:** Draft v0.3
- **Last updated:** 2026-11-22
- **Plugin name:** MightyPress. Code prefix `mighty-press` (see Section 2.1).

---

## 1. Goals

1. **One design system, any site.** A neutral base of design tokens that any site can override (colors, fonts, scales, logo) from its settings. Nothing in the code is tailored to a particular site.
2. **Tabbed, responsive editing.** Each block has a settings sidebar (Inspector) on the right with tabs for **Content / Style / Advanced**, plus responsive controls (desktop, tablet, mobile).
3. **Extensible CSS.** Blocks get their styling from tokens and a layered stylesheet, so a visual change happens in one place and every site picks it up.
4. **No lock-in.** Content stays readable and editable if the plugin is ever turned off. No paid dependencies.

### Non-goals (for now)

- A full page builder that replaces Gutenberg. We extend the native block editor.
- Marketplace or public release polish (licensing UI, onboarding wizards).
- Supporting the Classic Editor.

---

## 2. Platform & tooling

| Area | Standard |
|---|---|
| WordPress | 6.6 or newer |
| PHP | 8.1 or newer |
| Editor | Native Gutenberg block editor (block API v3, `block.json`) |
| Build | `@wordpress/scripts` (webpack, Babel, ESLint, Stylelint, Prettier) |
| JS | React through `@wordpress/element`; use `@wordpress/components` for every control before building a custom one |
| CSS source | SCSS, compiled to plain CSS; no runtime CSS-in-JS on the front end |
| PHP standard | WordPress Coding Standards (WPCS) through PHPCS |
| Text domain | `mighty-press` (follows the prefix) |
| Version control | Git in a private GitHub repo, with [Semantic Versioning](https://semver.org/) and tagged releases |
| Distribution | Release `.zip` attached to GitHub releases; each site self-updates from them |
| Target theme | Twenty Twenty-Five (block theme). Test every block against it; don't depend on its CSS |

### 2.1 Naming

| Where | Form | Example |
|---|---|---|
| Plugin folder and main file | `mighty-press` | `mighty-press/mighty-press.php` |
| Block namespace | `mighty-press/` | `mighty-press/section` |
| CSS classes | `.mighty-press-` | `.mighty-press-section__inner` |
| CSS variables | `--mighty-press-` | `--mighty-press-color-primary` |
| Cascade layers | `mighty-press.` | `@layer mighty-press.components` |
| Text domain | `mighty-press` | `__( 'Padding', 'mighty-press' )` |
| PHP namespace | `MightyPress\` | `MightyPress\Tokens\Compiler` |
| PHP functions, options, hooks | `mighty_press_` | `mighty_press_tokens` option, `mighty_press_instance_css` filter |
| JS globals | `mightyPress` | `window.mightyPress.tokens` |

The prefix is a public contract: never rename it once content exists.

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────────┐
│ Design tokens (JSON)  base.json + site override         │
└──────────────┬──────────────────────────────────────────┘
               │ compiled to
               ▼
┌─────────────────────────────────────────────────────────┐
│ CSS custom properties   :root { --mighty-press-color-primary … } │
└──────────────┬──────────────────────────────────────────┘
               │ consumed by
               ▼
┌─────────────────────────────────────────────────────────┐
│ Layered stylesheet   tokens → base → components → utils │
└──────────────┬──────────────────────────────────────────┘
               │ plus
               ▼
┌─────────────────────────────────────────────────────────┐
│ Per-block instance CSS  generated from Inspector values │
└─────────────────────────────────────────────────────────┘
```

### 3.1 Rendering: dynamic blocks

Blocks are **dynamic**: `save()` returns `null` (or only `<InnerBlocks.Content />` for containers) and PHP renders the markup through `render.php`.

**Why:** with static blocks, every markup change breaks block validation and needs a `deprecated` entry. Since this plugin will change a lot, server rendering lets the markup evolve without breaking saved posts.

### 3.2 Instance CSS

- Each block gets a stable `uniqueId` attribute, set once on insert and regenerated if the block is duplicated.
- The wrapper gets the class `mighty-press-block-{uniqueId}`.
- PHP builds the instance CSS from the block's attributes and collects it during render. All of it prints once in a single `<style id="mighty-press-instance-css">` tag. No inline `style=""` soup.
- Only attributes that differ from the default produce CSS.
- The editor builds the same CSS in JS so the preview matches. **Rule:** the PHP and JS generators share one schema (Section 5) and are covered by the same test fixtures.

### 3.3 Directory layout

```
mighty-press/
├── mighty-press.php                  # Plugin bootstrap (header, constants, autoload)
├── includes/                # PHP: token compiler, CSS generator, REST, settings
├── src/
│   ├── blocks/<block-name>/ # block.json, edit.js, render.php, style.scss, editor.scss
│   ├── components/          # Shared Inspector controls (ResponsiveControl, TokenColorPicker…)
│   ├── hooks/               # Shared React hooks (useUniqueId, useDeviceType…)
│   ├── styles/              # Global layered SCSS
│   └── tokens/              # base.json + schema
├── build/                   # Compiled output (git-ignored)
└── docs/
```

---

## 4. Design tokens

Tokens are the only source of raw values. **Blocks never hard-code a color, size, or font.** They point at a token, with an escape hatch for a custom value.

### 4.1 Token categories

| Category | Example token | CSS variable |
|---|---|---|
| Color | `color.primary` | `--mighty-press-color-primary` |
| Color (state) | `color.primary-hover` | `--mighty-press-color-primary-hover` |
| Font family | `font.heading` | `--mighty-press-font-heading` |
| Font size (fluid scale) | `size.text.lg` | `--mighty-press-size-text-lg` |
| Line height | `leading.tight` | `--mighty-press-leading-tight` |
| Font weight | `weight.bold` | `--mighty-press-weight-bold` |
| Spacing scale | `space.4` | `--mighty-press-space-4` |
| Radius | `radius.md` | `--mighty-press-radius-md` |
| Shadow | `shadow.lg` | `--mighty-press-shadow-lg` |
| Breakpoint | `bp.tablet` | not a variable (used at build time) |
| Content width | `width.content` | `--mighty-press-width-content` |

### 4.2 Default scales

- **Spacing:** `0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24`, based on `0.25rem` (so `space.4 = 1rem`).
- **Type scale:** `xs, sm, base, lg, xl, 2xl, 3xl, 4xl, 5xl`, fluid with `clamp()` between the mobile and desktop sizes.
- **Breakpoints:** mobile `< 768px`, tablet `768–1024px`, desktop `> 1024px`. Matches the Gutenberg device preview.

### 4.3 Named text styles

Text styles bundle tokens into presets that the Inspector shows as a dropdown, such as **Display, H1–H6, Lead, Body, Small, Eyebrow, Button**. Each preset defines family, size, weight, line height, letter spacing, and text transform. Picking a preset then changing one value saves only that override.

### 4.4 Base and site overrides

```
base.json            ← shared, in this repo, versioned
  └─ site override   ← stored per site (wp_options), only the keys that differ
       = resolved tokens → compiled CSS file in uploads/, cache-busted by hash
```

- **Site-agnostic:** `base.json` holds neutral defaults, not any one site's branding. Every token can be overridden per site, and no site-specific value belongs in the code.
- `base.json` is **bundled in the plugin**. Changes reach the sites through a plugin release and update. No site depends on another site being online.
- Overrides are edited from **Settings → MightyPress** with live preview.
- Overrides can be **exported/imported as JSON**, so a site's look can be backed up or copied.
- A version bump to `base.json` never deletes a site override. Renamed tokens need a migration (see 8.3).

---

## 5. Block attribute schema

Every block uses these shared attribute shapes. They are what the PHP and JS CSS generators read.

### 5.1 Token-or-custom value

```json
{ "token": "color.primary" }          // preferred
{ "custom": "#1a2b3c" }               // escape hatch
```

### 5.2 Responsive value

```json
{ "desktop": { "token": "space.8" }, "tablet": null, "mobile": { "token": "space.4" } }
```

`null` means "inherit from the next larger breakpoint." Desktop is the base, and smaller breakpoints are `max-width` overrides.

### 5.3 Box (padding, margin, radius)

```json
{ "top": …, "right": …, "bottom": …, "left": …, "linked": true }
```

Each side is a token-or-custom value, wrapped in a responsive value.

### 5.4 Shared attribute groups

Every block that supports them reuses the same group names. No per-block renaming.

| Group | Contents |
|---|---|
| `typography` | `preset`, `family`, `size`, `weight`, `lineHeight`, `letterSpacing`, `transform` |
| `colors` | `text`, `background`, `link`, `linkHover` |
| `spacing` | `padding`, `margin`, `gap` |
| `border` | `width`, `style`, `color`, `radius` |
| `background` | `type` (color, gradient, image, video), `overlay`, `position`, `size` |
| `visibility` | `hideOnDesktop`, `hideOnTablet`, `hideOnMobile` |
| `advanced` | `anchor`, `className`, `customCss` (scoped to the block's selector) |

---

## 6. Editor UX standard (Inspector)

### 6.1 Tab structure

Every block's sidebar uses the same three tabs, in this order:

1. **Content.** What the block shows: layout, columns, links, media, text alignment.
2. **Style.** How it looks: typography, colors, background, border, shadow.
3. **Advanced.** Spacing, visibility, anchor, CSS class, custom CSS, z-index.

### 6.2 Control rules

- Panels within a tab are collapsible. The most-used panel is open by default.
- Any setting that can vary by device shows the **device switcher** (desktop, tablet, mobile icons) next to its label, linked to the editor's device preview.
- Color controls show the **token palette first**, then "Custom."
- Size controls show the **token scale as a stepped slider**, with a unit input for custom values.
- Every control has a **reset** button that clears the value back to the default (not to zero).
- A small dot marks settings that have been changed from the default, so overrides are visible at a glance.
- Labels use sentence case and plain words ("Space between items," not "Gap").

### 6.3 Shared components (build once, use everywhere)

`ResponsiveControl`, `TokenColorPicker`, `TokenSizeControl`, `BoxControl`, `TypographyControl`, `BackgroundControl`, `BorderControl`, `InspectorTabs`, `ResetButton`.

---

## 7. CSS standard

### 7.1 Cascade layers

All plugin CSS goes into named layers so the order is explicit and theme CSS can still win where it should:

```css
@layer mighty-press.tokens, mighty-press.base, mighty-press.components, mighty-press.utilities, mighty-press.instance;
```

- `mighty-press.tokens`: `:root` custom properties only.
- `mighty-press.base`: element defaults inside `.mighty-press-*` blocks only. **Never style bare `body`, `h1`, or `a` globally.**
- `mighty-press.components`: one file per block.
- `mighty-press.utilities`: small single-purpose classes (`.mighty-press-u-hide-mobile`).
- `mighty-press.instance`: generated per-block CSS (Section 3.2).

### 7.2 Naming

- BEM-style with the prefix: `.mighty-press-section`, `.mighty-press-section__inner`, `.mighty-press-section--full-width`.
- State classes: `.is-active`, `.has-overlay`.
- Utilities: `.mighty-press-u-*`.
- CSS variables: `--mighty-press-{category}-{name}`. Block-local variables: `--mighty-press-section-gap`.

### 7.3 Rules

- Components read **block-local custom properties** that fall back to tokens: `gap: var(--mighty-press-section-gap, var(--mighty-press-space-6));`. Instance CSS only needs to set the variable.
- Prefer logical properties (`margin-inline`, `padding-block`).
- No `!important`, except inside `mighty-press.utilities` visibility classes.
- Mobile CSS must not break with JavaScript turned off.
- Front-end CSS loads only for blocks on the page (`block.json` `style` handles this).

---

## 8. Code standards

### 8.1 PHP

- Namespaced: `MightyPress\…`, PSR-4 autoloading from `includes/`.
- Escape on output (`esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`). Sanitize on input. Check capabilities and nonces on every settings save and REST route.
- `customCss` is sanitized, scoped to the block selector, and only editable by users with `unfiltered_html`.

### 8.2 JavaScript

- Function components and hooks only.
- One block per folder. Shared logic goes in `src/components` or `src/hooks`, never copied between blocks.
- Every user-facing string goes through `__()` with the `mighty-press` text domain.

### 8.3 Compatibility

- Attribute shapes are a public contract. Renaming or reshaping one needs a migration in PHP render and a CHANGELOG entry under **Changed** or **Breaking**.
- Token renames ship with an alias map for at least one minor version.

### 8.4 Accessibility

- Color tokens meet WCAG AA contrast for their intended pairings, checked when tokens are saved.
- Interactive blocks (tabs, accordions) are keyboard-operable with correct ARIA.
- Headings keep a real heading level. The visual style preset is separate from the semantic level.

### 8.5 Performance budget

- Front-end CSS for a typical page is under 30 KB (gzipped).
- No front-end JavaScript unless a block needs interaction. When it does, use the Interactivity API or a small vanilla script that loads only for that block.

---

## 9. Block roadmap

| Phase | Blocks |
|---|---|
| 1. Foundation | Section (container with inner width, background, padding), Row/Columns, Advanced Heading, Advanced Text, Button / Button Group, Spacer |
| 2. Content | Image, Icon, Icon List, Card, Testimonial |
| 3. Interactive | Accordion, Tabs, Slider (if needed) |
| 4. Site parts | Header/navigation helpers, Footer patterns, reusable patterns library |

Track the detailed to-dos in [TODO.md](../TODO.md).

---

## 10. How to change this standard

1. Edit this file in the same commit as the code that needs the change.
2. Bump the **Status** version at the top (minor for additions, major for anything that changes existing attribute shapes or tokens).
3. Add a line to [CHANGELOG.md](../CHANGELOG.md) under the **Design standard** heading for that release.
