# Design Standard

> The rulebook for this plugin. Every block, setting, and stylesheet follows it.
> If code and this document disagree, fix one of them in the same change and log it in [CHANGELOG.md](../CHANGELOG.md).

- **Status:** v0.15
- **Last updated:** 2026-12-10
- **Plugin name:** MightyPress. Code prefix `mighty-press` (see Section 2.1).

---

## 1. Goals

1. **One design system, any site.** A neutral base of design tokens that any site can override (colors, fonts, scales, logo) from its settings. Nothing in the code is tailored to a particular site.
2. **Tabbed, responsive editing.** Each block has a settings sidebar (Inspector) on the right with tabs for **Content / Style / Advanced**, plus responsive controls (desktop, tablet, mobile).
3. **Extensible CSS.** Blocks get their styling from tokens and a predictable specificity ladder (Section 7.1), so a visual change happens in one place and every site picks it up.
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
| Instance class | `mighty-press-block-` | `.mighty-press-block-ab12cd34` |
| Text style class | `mighty-press-text-` | `.mighty-press-text-h2` |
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
- Instance selector: `:root .{base-class}.mighty-press-block-{uniqueId}` (see 7.1 for why).
- **Front end:** `MightyPress\Blocks\Render::wrapper()` generates the CSS during render and adds it to one src-less style handle, `mighty-press-instance`. WordPress prints it once as `<style id="mighty-press-instance-inline-css">`: in `<head>` for block themes (templates render before `wp_head`), with the late styles in the footer for classic themes. No inline `style=""` soup.
- **Editor:** `useInstanceCss()` runs the JS generator and keeps one `<style id="mighty-press-css-{clientId}">` per block in the editor iframe's `<head>`.
- Empty values produce no CSS. Defaults declared in `block.json` are real values and do produce CSS.
- **Rule:** PHP (`includes/Css/Generator.php`) and JS (`src/css/generator.js`) read the same style maps (5.5) and must produce byte-identical output for every fixture in `tests/fixtures/css/`. `npm test` checks both. Change them together.

### 3.3 Directory layout

```
mighty-press/
├── mighty-press.php         # Plugin bootstrap (header, constants, autoloader)
├── includes/                # PHP, PSR-4 under MightyPress\
│   ├── Css/                 # Generator (pure PHP), Instance (collects CSS)
│   ├── Tokens/              # Compiler (pure PHP), Store (options + CSS file)
│   ├── Blocks/              # Registry, Render helper, Security (customCss filter)
│   └── Admin/               # Settings page
├── schema/blocks/*.json     # Style maps, shared by PHP and JS (5.5)
├── tokens/base.json         # Neutral base design tokens
├── src/
│   ├── blocks/<name>/       # block.json, index.js, edit.js, render.php, style.scss
│   ├── editor/              # Shared editor library entry (build/editor.js, see 8.2)
│   ├── components/          # Shared Inspector controls and panels
│   ├── hooks/               # useDevice, useUniqueId, useInstanceCss
│   ├── css/generator.js     # JS twin of the PHP generator
│   ├── utils/               # Attribute, token and wrapper helpers
│   └── styles/              # global (front + canvas), editor-canvas, editor-ui
├── tests/                   # fixtures/css, js (node:test), php (plain runner), e2e (Playwright)
├── build/                   # Compiled output (git-ignored)
└── docs/                    # DESIGN-STANDARD.md, design-guide.json (generated, 3.4)

`schema/` and `tokens/` sit at the top level, not in `src/`, because PHP reads them at runtime and they ship in the release zip.
```

### 3.4 Design guide (machine-readable)

`docs/design-guide.json` is the export of this standard for other projects and agents, mainly for rebuilding an existing theme's design on MightyPress. It holds every token (value, variable, role), text style, block and attribute (shape, allowed values, CSS it writes, whether the editor edits it per device), the block markup rules, a migration procedure, and draft-07 JSON Schemas for a token override file and each block's attributes.

- It is generated by `scripts/design-guide.cjs` (`npm run guide`) from `tokens/base.json`, `src/blocks/*/block.json` and `schema/blocks/*.json`. Never edit the JSON by hand.
- The prose (token roles, attribute descriptions, mapping hints) lives in the script. The script refuses to build when a block, attribute, token category, color or gradient has no description, so new ones must be described.
- `npm test` fails when the committed file is out of date, or when a limit the script mirrors (fluid viewports, value lengths, breakpoints, textures) differs from the code.
- When the guide and this standard disagree, this standard wins; fix the script.

---

## 4. Design tokens

Tokens are the only source of raw values. **Blocks never hard-code a color, size, or font.** They point at a token, with an escape hatch for a custom value.

### 4.1 Token categories

| Category | Example token | CSS variable |
|---|---|---|
| Color | `color.primary` | `--mighty-press-color-primary` |
| Color (state) | `color.primary-hover` | `--mighty-press-color-primary-hover` |
| Gradient | `gradient.brand` | `--mighty-press-gradient-brand` (built from color variables, so it follows the palette) |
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
- **Gradients:** `brand` (primary → secondary), `warm` (accent → primary), `dusk` (secondary → heading), `glow` (a radial accent glow over the background color), `shade` (transparent → dark, for text over photos).
- **Type scale:** `xs, sm, base, lg, xl, 2xl, 3xl, 4xl, 5xl, 6xl, 7xl, 8xl, 9xl`, fluid with `clamp()` between the mobile and desktop sizes. `6xl`–`9xl` are display sizes for hero text (up to `10rem` on desktop, `4.5rem` on phones so words still fit).
- **Breakpoints:** mobile `< 768px`, tablet `768–1024px`, desktop `> 1024px`. Matches the Gutenberg device preview.
- **Widths:** `width.content` and `width.wide` follow the theme's layout sizes (`var(--wp--style--global--content-size, 720px)`, `var(--wp--style--global--wide-size, 1200px)`), so blocks line up with the theme's post title and other content on any block theme. The fallbacks apply when a theme sets none. Sites can still override them with fixed values. Section content defaults to `width.content`.

### 4.3 Named text styles

Text styles bundle tokens into presets that the Inspector shows as a dropdown, such as **Display, Display large, Display extra large, H1–H6, Lead, Body, Small, Eyebrow, Button**. Each preset defines family, size, weight, line height, letter spacing, and text transform. Picking a preset then changing one value saves only that override.

The compiler turns each preset into variables (`--mighty-press-text-h2-size`) and a class (`:root .mighty-press-text-h2`). Blocks add the class for their chosen preset, or their default (`h{level}` for headings, `body` for text, `button` for buttons), so presets need no per-block CSS. Instance typography (0,3,0) overrides the preset class (0,2,0) one property at a time.

### 4.4 Base and site overrides

```
base.json            ← shared, in this repo, versioned
  └─ site override   ← option `mighty_press_token_overrides`, only keys that differ
       = resolved tokens → uploads/mighty-press/tokens-{hash}.css (inline fallback)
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

A missing or `null` device means "inherit from the next larger breakpoint." Desktop is the base, and smaller breakpoints are `max-width` overrides (tablet `1024px`, mobile `767px`). Any value may be responsive. The generator detects it by its keys (only `desktop`, `tablet`, `mobile`), and the editor always writes responsive fields in this form.

### 5.3 Box (padding, margin, radius)

```json
{ "top": …, "right": …, "bottom": …, "left": …, "linked": true }
```

Each side is a token-or-custom value, and the whole box is wrapped in a responsive value. `linked` only matters to the editor.

### 5.4 Shared attribute groups

Every block that supports them reuses the same group names. No per-block renaming.

| Group | Contents |
|---|---|
| `typography` | `preset`, `family`, `size`, `weight`, `lineHeight`, `letterSpacing`, `transform` |
| `colors` | `text`, `background`, `link`, plus block-specific keys (button: `border`, `textHover`, `backgroundHover`, `borderHover`) |
| `spacing` | `padding`, `margin` (gaps are block-level: `columnGap`, `rowGap`, `gap`) |
| `border` | `width`, `style`, `color`, `radius` (corners) |
| `shadow` | token-or-custom (top-level attribute) |
| `background` | `image` (`{ id, url }`), `position`, `size`, `repeat`, `overlayColor`, `overlayOpacity`, `gradient` (token-or-custom), `texture` (one of the built-in keys), `textureColor`, `textureOpacity`, `textureScale` (px), `fixed` (background color lives in `colors.background`; see 6.7) |
| `visibility` | `hideOnDesktop`, `hideOnTablet`, `hideOnMobile` |
| top-level | `uniqueId`, `anchor`, `customCss` (`selector` is replaced by the instance selector; needs `unfiltered_html`). `className` comes from core. |

### 5.5 Style maps

Each block has `schema/blocks/{name}.json`: `{ "base": "mighty-press-section", "rules": [ … ] }`. A rule maps one attribute path to CSS:

| Key | Meaning |
|---|---|
| `attr` | Dotted attribute path, e.g. `spacing.padding` |
| `property` | CSS property or custom property. Box types use `{side}`, e.g. `padding-{side}` |
| `type` | `value` (default: token-or-custom), `box`, `corners`, `raw`, `image` |
| `selector` | Appended to the instance selector, e.g. `" a"`, `"::before"` |
| `enum` / `values` / `min` `max` `unit` | `raw` only: an allow-list, a lookup table, or a bounded number |

Custom values are rejected if they contain `; { } < > \`, `/*`, `url(` or `expression(`. Unknown tokens, enum misses and out-of-range numbers produce no CSS.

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

In `src/components`: `InspectorTabs`, `ControlHeader` (label, changed dot, device switcher, reset), `Field` / `ResponsiveField`, `TokenColorPicker`, `TokenSizeControl`, `TokenSelectControl`, `BoxControl`, and the panels `TypographyPanel`, `ColorsPanel`, `SpacingPanel`, `BorderPanel`, `BackgroundPanel`, `VisibilityPanel`, `AdvancedPanel`, `AdvancedTab`. Blocks call `useMightyBlockProps()` (`src/editor/block-props.js`) for uniqueId, instance CSS and wrapper classes.

Blocks hidden on the current preview device stay visible but faded in the editor (`.is-mighty-press-hidden`), so they can still be edited.

### 6.4 Quick settings pop-up

The same tabs are also shown in a floating panel next to the selected block, so a block can be styled without the sidebar. `InspectorTabs` renders both; blocks don't do anything extra.

- **Opens** when a block is selected, if the user's "open automatically" preference is on (default; the pin button in the pop-up header, stored in `core/preferences` as `mighty-press` / `quickSettingsAutoOpen`).
- **Takes over from the sidebar.** WordPress shows its settings sidebar by default, so when the pop-up opens it closes the sidebar, and gives the same sidebar back when the selection moves to a block without a pop-up or to nothing.
- **The user's sidebar choice sticks.** Opening the sidebar while a block with a pop-up is selected ("Open in sidebar", or WordPress's own button) closes the pop-up, and pop-ups stop opening by themselves until the user clicks the cog or closes the sidebar.
- **Toolbar cog** ("Quick settings") opens or closes it at any time, closing the sidebar first if it's open.
- **Hides while typing**, like the block toolbar, and comes back when the mouse moves. It doesn't take focus when it opens, so typing in the block keeps working.
- Closes with its close button, Escape (when focus is inside it), or when the block is deselected. Clicking back into the block doesn't close it.
- Placed to the right of the block (flips or shifts to stay on screen), at most `min(70vh, 640px)` tall with its own scroll.
- **Looks different from the sidebar** so it's clear which panel is which: a 2px accent frame, 10px corners and a soft shadow, an accent dot before the title, and the active tab in the accent. It's editor chrome, not site design, so the accent is the fixed `--mighty-press-ui-accent` (violet `#5b4bdb`, chosen to differ from WordPress blue) set on `.mighty-press-quick-settings`, not a token.

### 6.5 Layout guides

Faint outlines in the editor canvas show each layout box, so spacing and alignment can be checked by eye. They never reach the front end.

- `useMightyBlockProps()` adds `has-mighty-press-guides` to every block wrapper while the user's preference is on (`core/preferences`, `mighty-press` / `layoutGuides`, default on). `render.php` never outputs it.
- Turned on and off with **Layout guides** in the editor's Options (⋮) menu: at the top level up to WordPress 7.1, under **View › Panels** from 7.2 (where WordPress puts every plugin's menu items). It's a `PluginMoreMenuItem` with `role="menuitemcheckbox"`. Before 7.2 it shows its own check icon; 7.2's menu draws the check itself, so the icon is skipped there (`wpAtLeast( '7.2' )`, from `window.mightyPress.wpVersion`). The plugin is registered with `icon: null` so WordPress doesn't put a plugin icon in the check's place.
- Styles live in `src/styles/editor-canvas.scss`. Layout boxes are dashed: Section edge (blue), Section content width (light blue), Row (violet), Column (green). Content blocks (Heading, Text, Buttons) are dotted (peach).
- Guides use `outline`, so they never change layout. They're editor chrome, not site design, so they use fixed pastel `--mighty-press-guide-*` colors instead of tokens. They're skipped on blocks faded for the current preview device.
- A new block type adds its own guide rule to the same file: dashed for layout boxes, dotted for content.

### 6.6 Text selection toolbar

Selecting text inside a MightyPress block's rich text (Heading, Text) shows a small toolbar under the selection, so single words can be styled without touching the whole block. It lives in `src/editor/text-toolbar.js` and is the `edit` of the `mighty-press/color` format, so blocks don't do anything extra. Blocks that limit `allowedFormats` (Button) don't get it.

- **Bold, Italic, Underline, Strikethrough** toggle WordPress's own formats (`core/bold`, `core/italic`, `core/underline`, `core/strikethrough`). **Clear** removes all of these and the color from the selection.
- **Size:** the same `TokenSizeControl` as Typography, over `size.text`. A token is saved as `<span class="mighty-press-size" data-size="{key}" style="font-size: var(--mighty-press-size-text-{key});">`, a custom size as a literal `font-size:` value. **Default size** removes it. This is how a few words get very large without changing the whole block.
- **Color:** the same `TokenColorPicker` as the Colors panel. A token is saved as `<span class="mighty-press-color" data-color="{key}" style="color: var(--mighty-press-color-{key});">`, so the text follows later palette changes. A custom color is saved as a literal `color:` value. **Default color** removes it.
- Markup is plain `span`/`strong`/`em`/`s` with inline styles (`color`, `font-size`, `text-decoration`, including `var()` and `clamp()`) that `wp_kses_post` keeps, so it renders the same for users without `unfiltered_html`, and needs no front-end CSS.
- It never takes focus from the text, and it goes away when the selection collapses.

### 6.7 Section background: gradients, textures and fixed image

Sections are full bleed by default (`align: full`), with content held to the content width. On top of the background color and image, the Background panel adds:

- **Layers, bottom to top:** background color, image, gradient (all on the section itself), overlay (`::before`), texture (`::after`), content. Instance CSS sets the gradient and image settings as variables (`--mighty-press-section-gradient`, `--mighty-press-section-image`, `-image-position`, `-image-size`, `-image-repeat`), and `style.scss` combines them into two background layers. The gradient layer is always `100% 100%`, so image size and repeat only affect the image. The section declares every one of these variables with a default, so nested sections don't inherit them.
- **Gradient:** `TokenGradientPicker`: the gradient tokens as swatches, then **Custom gradient**, which opens WordPress's gradient editor (stops, angle, linear or radial, and the theme's own gradients). A custom gradient is saved as a literal string (`{ custom }`, at most 400 characters, the generator's limit for any custom value). Gradients with transparent stops tint the image or color underneath.

- **Texture:** `dots`, `grid`, `lines` (diagonal), `crosshatch`, `grain`. Drawn on the section's `::after` (above the overlay on `::before`, below the content) as a CSS `mask-image` over a layer filled with **Texture color** (default `currentColor`, so it follows the text color), at **Texture opacity** (default 0.15) and **Texture scale** (tile size in px, default 24). The patterns are gradients or an inline SVG in `src/blocks/section/style.scss`; masks only use alpha, so the `#000` in them isn't a design color. Instance CSS only sets `--mighty-press-section-texture-{color,opacity,size}`, never `url()`.
- **Fixed while scrolling** (`fixed`, needs an image): `background-attachment: fixed`, so the page scrolls past the image. iOS Safari can't render this properly, so it falls back to a normal scrolling image there (`@supports (-webkit-touch-callout: none)`).
- The state classes (`has-overlay`, `has-texture has-texture-{key}`, `has-fixed-background`) come from `Render::background_classes()` and its twin `backgroundClasses()` in `src/utils/wrapper.js`. Both check the texture against the same list (`BACKGROUND_TEXTURES`). Their rules use `:where()` to stay at (0,2,0)-level specificity.
- A new texture adds its key to both lists, an option in `BackgroundPanel`, and a `has-texture-{key}` rule that sets `--mighty-press-texture`.

---

## 7. CSS standard

### 7.1 Specificity ladder (no cascade layers)

v0.1 of this standard used `@layer`. That was dropped: unlayered CSS always beats layered CSS, and theme and global styles are unlayered, so even `h1 { … }` from a theme would beat every plugin rule. Order is set by specificity instead:

| Level | Selector shape | Specificity | Example |
|---|---|---|---|
| Theme / global styles | `:root :where(h1)`, `h1` | (0,1,0) or lower | Twenty Twenty-Five |
| Component and preset CSS | `:root .mighty-press-x` | (0,2,0) | `src/blocks/*/style.scss` |
| Instance CSS | `:root .mighty-press-x.mighty-press-block-{id}` | (0,3,0) | generated |
| Visibility utilities | `.mighty-press-u-hide-*` with `!important` | n/a | `global.scss` |

- Tokens are plain `:root { --mighty-press-* }` variables.
- Component rules with extra conditions must not climb a level. Wrap the extra condition in `:where()`, e.g. `&:where(.has-overlay)::before` stays at (0,2,1), below instance `::before` (0,3,1).
- **Never style bare `body`, `h1`, or `a` globally.** Element defaults only apply inside `.mighty-press-*` blocks.

### 7.2 Naming

- BEM-style with the prefix: `.mighty-press-section`, `.mighty-press-section__inner`, `.mighty-press-section--full-width`.
- State classes: `.is-active`, `.has-overlay`.
- Utilities: `.mighty-press-u-*`.
- CSS variables: `--mighty-press-{category}-{name}`. Block-local variables: `--mighty-press-section-gap`.

### 7.3 Rules

- Where a variant or state would compete with instance CSS, components read **block-local custom properties** and the instance sets the variable. Example: button variants set `--mighty-press-button-bg`, `:hover` reads `var(--mighty-press-button-bg-hover, var(--mighty-press-button-bg))`, and the instance only sets the variables.
- Prefer logical properties (`margin-inline`, `padding-block`).
- No `!important`, except the visibility utilities.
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
- Blocks import shared code only from `@mighty-press/editor` (re-exported by `src/editor/index.js`), never by relative path into `src/components`, `src/hooks` or `src/utils`. That library is built once as `build/editor.js`, registered as the `mighty-press-editor` script, and exposed as `window.mightyPress.editor`; webpack turns the import into that global and adds the handle to each block's dependencies. A relative import would bundle a second copy into the block. Style maps (`schema/blocks/*.json`) are still imported directly.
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

## 9. Roadmap

| Phase | Scope |
|---|---|
| 1. Foundation (done in 0.1.0-alpha.1) | Section, Row + Column (grid with per-device layout presets: equal, stacked, two per row, 33/67, 25/50/25…), Advanced Heading, Advanced Text, Buttons + Button (fill / outline / text), Spacer |
| 2. Theming foundation | Style presets, dark mode tokens, section color schemes, theme defaults layer (base → theme → site), font loading, global styles sync, derived colors, saved block styles |
| 3. Extension API and dynamic content | Public API for add-on blocks, block bindings, query loop, custom HTML attributes, conditional visibility |
| 4. Content | Image, Card, Icon, Icon List, Slider, Tabs, Accordion, Progress, Marquee, Live indicator, Testimonial |
| 5. Site Editor and site parts | Template parts, sticky / overlay sections, Brand, Navigation, Dark mode toggle, patterns |
| 6. Effects | Backgrounds on Row and Column, uploaded textures, shape dividers, animated background layers, hover and entrance effects |

Site-specific features (a station's schedule, a store's product feed) never go in this plugin. They belong in companion plugins built on the Phase 3 extension API.

Track the detailed to-dos in [TODO.md](../TODO.md).

---

## 10. How to change this standard

1. Edit this file in the same commit as the code that needs the change.
2. Bump the **Status** version at the top (minor for additions, major for anything that changes existing attribute shapes or tokens).
3. Add a line to [CHANGELOG.md](../CHANGELOG.md) under the **Design standard** heading for that release.
