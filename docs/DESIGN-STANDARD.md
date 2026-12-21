# Design Standard

> The rulebook for this plugin. Every block, setting, and stylesheet follows it.
> If code and this document disagree, fix one of them in the same change and log it in [CHANGELOG.md](../CHANGELOG.md).

- **Status:** v0.29
- **Last updated:** 2026-12-11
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
| PHP functions, options, hooks | `mighty_press_` | `mighty_press_tokens` option, `mighty_press_instance_css` filter, `mighty_press_theme` filter |
| Theme file | `mighty-press.json` | in the theme root (4.4) |
| Page scheme attribute | `data-mighty-press-scheme` | `<html data-mighty-press-scheme="dark">` |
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
- It also writes standalone draft-07 schemas from the same definitions: `schema/theme.schema.json` (a theme's `mighty-press.json`, 4.4) and `schema/overrides.schema.json` (a settings export). Theme files can point `"$schema"` at the first; `npm test` fails when either is stale.
- When the guide and this standard disagree, this standard wins; fix the script.

### 3.5 Extension API (add-on blocks)

Other plugins (companion plugins, D-6 in TODO.md) build blocks that work like MightyPress's own: same style maps, CSS generator, shared attributes, Inspector tabs, tokens, category, saved block styles and security rules. The API is versioned separately from the plugin: `MIGHTY_PRESS_API_VERSION` (PHP) and `API_VERSION` (JS), semver. Within a major version, nothing listed here is removed or changes meaning; additions bump the minor. Anything not listed is internal and may change in any release.

**PHP** (`includes/api.php`, loaded with the plugin; check `function_exists()` and the API major before use):

| Function | Does |
|---|---|
| `mighty_press_register_block( $path, $args )` | Call on `init`. Registers block.json at `$path` with a style map (`$args['map']`: array or JSON path; default `{dir}/style-map.json`); other `$args` go to `register_block_type()`. Returns the block type, or `false` with a `_doing_it_wrong` notice |
| `mighty_press_block_wrapper( $block, $attributes, $extra )` | In `render.php`: wrapper attributes (base, instance, scheme, visibility and motion classes, anchor, custom HTML attributes) and the queued instance CSS. `$block` is the `WP_Block` or the block name |
| `mighty_press_generate_css( $map, $attributes, $id, $custom_css )` | Instance CSS; byte-identical to JS `generate()` |
| `mighty_press_style_map( $name )`, `mighty_press_is_block( $name )` | A registered block's map; whether a block is MightyPress-powered |
| `mighty_press_tokens()` | The resolved token document (4.4) |
| `mighty_press_icon( $key, $label )` | Inline SVG for a bundled icon (6.13), or `''` |
| Filter `mighty_press_visibility_options` | Switches for the "Show only when" condition (6.12): `key => { label, callback }` |
| Filter `mighty_press_query_args( $args, $settings, $query )` | `WP_Query` args after the Query Loop filters (6.11), front end and editor preview. Add-ons read their own keys from `query.mightyPress` (`$settings`) |

**Rules for add-on blocks:**

- Own namespace and class prefix. `mighty-press/` blocks and `mighty-press*` base classes are refused. `"category": "mighty-press"` puts the block with ours.
- Dynamic (`render.php`, `save()` returns `null` or `InnerBlocks.Content`), with `mighty_press_block_wrapper()` on the outermost element.
- **Common attributes** `uniqueId`, `anchor`, `customCss`, `blockStyle`, `htmlAttributes`, `visibility`, `spacing`, `motion` (since 1.2.0) are added to the block's attributes when block.json doesn't declare them (`Registry::COMMON_ATTRIBUTES`; every MightyPress block declares them too). Their CSS comes from the add-on's style map, so a map that offers padding needs the `spacing.padding` rule.
- Style map: 5.5, with `base` as the add-on's own class. Component CSS follows 7.1 at `:root .{base}` (0,2,0); use `--mighty-press-*` tokens, never hard-coded values.
- `customCss` is stripped for users without `unfiltered_html` (8.1); saved block styles (6.8) and the quick settings pop-up (6.4) work as for our blocks.

**JS** (`window.mightyPress.editor`, script handle `mighty-press-editor`; add it to the block's editor script dependencies, or build with `@wordpress/scripts` and wrap the config in `withMightyPress()` from `scripts/webpack-addon.cjs` (copy the file into the add-on). That maps `import … from '@mighty-press/editor'` to the global and lists the handle in each `index.asset.php`; this plugin's own `webpack.config.js` uses it too). Stable exports:

- `useMightyBlockProps( map, props, options )`: the block wrapper's props. Pass `null` as `map` to use the map registered in PHP (sent to the editor as `window.mightyPress.styleMaps`).
- `InspectorTabs`, `QuickSettings`; panels `TypographyPanel`, `ColorsPanel`, `BorderPanel`, `BackgroundPanel`, `SpacingPanel`, `VisibilityPanel`, `MotionPanel`, `AdvancedPanel`, `AdvancedTab`; fields `Field`, `ResponsiveField`, `SelectField`, `ColorField`; `TokenColorPicker`, `TokenGradientPicker`, `TokenSizeControl`, `TokenSelectControl`, `BoxControl`, `ALIGN_OPTIONS`.
- `IconPicker`, `MightyIcon`, `ConditionsControl`, `QueryFiltersFill` (6.11).
- `bindAttributes`, `useDevice`, `generate`, `selector`, `validId`, `isMightyBlock`, `styleMap`, `iconMarkup`, `ICONS`, `backgroundClasses`, `COMMON_ATTRIBUTES`, `API_VERSION`.

`examples/acme-notice/` is a complete add-on that uses only this API (not shipped in the zip): `acme/notice` in plain JavaScript with no build step, and `acme/callout` in JSX built with wp-scripts (`npm run build:examples`; its style map is passed from `src/` because the build doesn't copy it). `tests/e2e/extension-api.spec.js` runs both when the add-on is active, as it is on the site `scripts/dev-site.sh` builds and in CI.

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

### 4.4 Token layers: base, theme, preset, site

```
base.json                 ← shared, in this plugin, versioned
  └─ theme layer          ← the active theme's mighty-press.json "tokens" (child theme first), or the mighty_press_theme filter
       └─ active preset   ← one of the theme's "presets", or a preset saved on this site
            └─ site override ← option mighty_press_token_overrides, only keys that differ from the layers below
                 = resolved tokens → uploads/mighty-press/tokens-{hash}.css (inline fallback)
```

- **Site-agnostic:** `base.json` holds neutral defaults, not any one site's branding. A theme brings its look in its own `mighty-press.json`, so every site running that theme gets it without an import; no theme- or site-specific value belongs in the plugin.
- `base.json` is **bundled in the plugin**. Changes reach the sites through a plugin release and update. No site depends on another site being online.
- **Theme file** (`mighty-press.json` in the theme root): `{ "tokens": {…}, "presets": { key: { "label", "tokens" } }, "settings": { "darkMode", "globalStyles" }, "fonts": [ … ], "blockStyles": { block: { key: { "label", "attributes" } } } }`. Every part is optional and cleaned like site overrides. Font `src` paths are relative to the theme folder. `Store::theme()` reads it once per request; `mighty_press_theme` filters the parsed array.
- **Style presets** are complete looks a site switches between (a theme's style variants). Theme presets are read-only; a site can save its current look as a preset (Settings → MightyPress → Save preset), which moves its overrides into the new preset and activates it. The active preset key is the option `mighty_press_preset`; site presets are `mighty_press_presets`.
- **Site overrides** are edited from **Settings → MightyPress** with live preview, and only keys that differ from base + theme + preset are kept.
- **Settings** (`darkMode`, `globalStyles`) resolve plugin default < theme file < site (option `mighty_press_settings`, which stores only values that differ from the theme's).
- Overrides, site presets, the active preset and site settings are **exported/imported as one JSON file**, so a site's look can be backed up or copied.
- A version bump to `base.json` never deletes a site override. Renamed tokens need a migration (see 8.3).

### 4.5 Color schemes and dark mode

- `schemes` is a reserved top-level key (no variables of its own). `schemes.{key}` is a partial token tree, usually `color` and `gradient`, plus optional `label` and `color-scheme` (`light`/`dark`), applied over the normal tokens.
- The compiler (`Compiler::schemes_css()`) writes, for each scheme, `:root .mighty-press-scheme-{key}` re-declaring **every** color and gradient variable (gradients and `color-mix()` colors are built from color variables, so they must be re-declared where colors change), plus `.mighty-press-scheme-light` with the normal values.
- `schemes.dark` is also the **page's dark mode**, controlled by `darkMode`: `system` (default; follow the visitor's OS), `light` or `dark` (default for visitors who haven't chosen), `off` (always light). The page scheme is the attribute `data-mighty-press-scheme="light|dark"` on `<html>`, set by a tiny inline script printed first in `<head>` (`Assets::print_scheme_script()`), before any stylesheet, so there's no flash of the wrong colors. Without JavaScript, `system` falls back to a `prefers-color-scheme` media query. The script exposes `window.mightyPressScheme` (`get()`, `set( 'dark' | 'light' | null )`, `toggle()`), remembers the visitor's choice in `localStorage`, and fires a `mighty-press-scheme` event on `document`. It's only printed when `schemes.dark` exists and `darkMode` isn't `off`.
- `.mighty-press-scheme-inverse` is dark on a light page and light on a dark page (always dark when `darkMode` is `off`).
- Blocks with a `scheme` attribute (Section, Column) get `has-scheme mighty-press-scheme-{key}` from `Render::scheme_classes()` / `schemeClasses()`. `global.scss` gives `.has-scheme` the scheme's background and text color, and headings and links inside it `color.heading` and `color.primary`, all at (0,2,0) so instance colors still win.
- The page itself (body background and text) only follows dark mode when something applies the tokens to it: the `globalStyles` setting (4.6) or the theme's CSS.
- **Settings page:** a **Dark colors** grid under Colors edits `schemes.dark.color` (an empty field keeps the light value; emptied schemes are removed). A live **contrast check** below it shows WCAG ratios for text, muted text, headings, links and button text against their backgrounds, light and (when set) dark, as they're typed; hex colors only. It warns, it doesn't block saving.
- **Editor preview:** **Preview dark colors** in the Options (⋮) menu (per user, `mighty-press` / `darkPreview`, off by default; only offered when the site has dark mode) sets `data-mighty-press-scheme="dark"` on the canvas iframe's `<html>`, the same switch the front end uses. Visitors are not affected.

### 4.6 Global styles sync

With `globalStyles` on, `Tokens\Global_Styles` filters `wp_theme_json_data_theme`:

- **Presets:** colors, gradients, font families, font sizes (`fluid: false`), spacing sizes and shadows become theme presets with slugs `mp-{key}` and values `var(--mighty-press-…)`, added after the theme's own presets (which keep working).
- **Styles:** page text and background, body font, links (`color.primary`), headings (`color.heading`, `font.heading`) and buttons (`color.primary` on `color.white`) point at the tokens.
- Values are variables, so presets, dark mode and schemes reach core blocks too. User global styles (Site Editor → Styles) still win. Off by default, so installing the plugin doesn't restyle an existing site.

### 4.7 Web fonts

`fonts` lists faces `{ family, src, weight, style }`: from the theme file (paths relative to the theme) and uploaded on Settings → MightyPress (stored in `uploads/mighty-press/fonts`, checked by extension and magic bytes: woff2, woff, ttf, otf; option `mighty_press_fonts`). `Compiler::font_faces()` writes `@font-face` rules (with `font-display: swap`) at the top of the token stylesheet, so they load on the front end and in the editor. `weight` is one value (`400`) or a variable-font range (`100 900`); optional `unicodeRange` (`U+0000-00FF, U+0131`) limits a face to some characters. Invalid faces are skipped. Font tokens then name the family.

**Google Fonts by name** (`Tokens\Google_Fonts`): the settings page takes a family name, weights (`400,700` or a variable range `100..900`), italics and character sets (latin, latin-ext, cyrillic, cyrillic-ext, greek, vietnamese). On save the plugin asks the Google Fonts CSS API once, downloads the woff2 files into `uploads/mighty-press/fonts` (checked by magic bytes; all or nothing), and stores them as normal faces with their `unicodeRange` and `source: "google"`. Faces that share one file (variable fonts) are merged into one weight range. Visitors' browsers never contact Google.

---

## 5. Block attribute schema

Every block uses these shared attribute shapes. They are what the PHP and JS CSS generators read.

### 5.1 Token-or-custom value

```json
{ "token": "color.primary" }          // preferred
{ "token": "color.accent", "alpha": 16 } // derived: the token at 16% opacity
{ "custom": "#1a2b3c" }               // escape hatch
```

`alpha` (an integer 0–99, colors only) compiles to `color-mix(in srgb, var(--mighty-press-color-accent) 16%, transparent)`, so a soft tint still follows palette, preset and scheme changes. Any other `alpha` is ignored. The color picker shows an **Opacity** slider once a token is picked (not in the text toolbar, because `wp_kses_post` strips `color-mix()` from inline styles). Site-wide derived colors are tokens whose value is a `color-mix()` of other color variables.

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
| `scheme` | Color scheme (top-level string, Section and Column): `inverse`, `light`, `dark` or a `schemes` key (4.5) |
| top-level | `uniqueId`, `anchor`, `htmlAttributes` (6.10), `blockStyle` (6.8), `customCss` (`selector` is replaced by the instance selector; needs `unfiltered_html`). `className` comes from core. |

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
- Placed to the right of the block (flips or shifts to stay on screen), at most `min(70vh, 640px)` tall with its own scroll. A header button moves it to the **left** of blocks instead (per user, `mighty-press` / `quickSettingsSide`).
- **Full-width blocks:** when a block is at least 90% of the canvas width and has an inner content box (`> [class$="__inner"]`, e.g. Section), the pop-up anchors to that box, so it sits beside the content instead of covering the block's edge.
- **Drag** the header to move it (pointer events; buttons in the header still click). Double-clicking the header, switching sides, or selecting another block puts it back.
- **Looks different from the sidebar** so it's clear which panel is which: a 2px accent frame, 10px corners and a soft shadow, an accent dot before the title, and the active tab in the accent. It's editor chrome, not site design, so the accent is the fixed `--mighty-press-ui-accent` (violet `#5b4bdb`, chosen to differ from WordPress blue) set on `.mighty-press-quick-settings`, not a token.

### 6.5 Layout guides

Faint outlines in the editor canvas show each layout box, so spacing and alignment can be checked by eye. They never reach the front end.

- `useMightyBlockProps()` adds `has-mighty-press-guides` to every block wrapper while the user's preference is on (`core/preferences`, `mighty-press` / `layoutGuides`, default on). `render.php` never outputs it.
- Turned on and off with **Layout guides** in the editor's Options (⋮) menu: at the top level up to WordPress 7.1, under **View › Panels** from 7.2 (where WordPress puts every plugin's menu items). It's a `PluginMoreMenuItem` with `role="menuitemcheckbox"`. Before 7.2 it shows its own check icon; 7.2's menu draws the check itself, so the icon is skipped there (`wpAtLeast( '7.2' )`, from `window.mightyPress.wpVersion`). The plugin is registered with `icon: null` so WordPress doesn't put a plugin icon in the check's place.
- Styles live in `src/styles/editor-canvas.scss`. Layout boxes are dashed: Section edge (blue), Section content width (light blue), Row (violet), Column (green). Content blocks (Heading, Text, Buttons) are dotted (peach).
- Guides use `outline`, so they never change layout. They're editor chrome, not site design, so they use fixed pastel `--mighty-press-guide-*` colors instead of tokens. They're skipped on blocks faded for the current preview device.
- A new block type adds its own guide rule to the same file: dashed for layout boxes, dotted for content.
- **Hover overlay** (`LayoutHoverOverlay`, a `registerPlugin` render with no UI): while guides are on, hovering a Section, Row or Column shades its padding (and the Section content box's), shades the gaps between a Row's columns, and labels the box with its block name and size (`Row 640 × 320`). It's one `position: fixed`, `pointer-events: none` layer in the canvas document, drawn from `getBoundingClientRect()`, so it never changes layout or catches clicks.

### 6.6 Text selection toolbar

Selecting text inside a MightyPress block's rich text (Heading, Text) shows a small toolbar under the selection, so single words can be styled without touching the whole block. It lives in `src/editor/text-toolbar.js` and is the `edit` of the `mighty-press/color` format, so blocks don't do anything extra. Blocks that limit `allowedFormats` (Button) don't get it.

- **Bold, Italic, Underline, Strikethrough** toggle WordPress's own formats (`core/bold`, `core/italic`, `core/underline`, `core/strikethrough`). **Clear** removes all of these and the color from the selection.
- **Size:** the same `TokenSizeControl` as Typography, over `size.text`. A token is saved as `<span class="mighty-press-size" data-size="{key}" style="font-size: var(--mighty-press-size-text-{key});">`, a custom size as a literal `font-size:` value. **Default size** removes it. This is how a few words get very large without changing the whole block.
- **Highlight:** a second `TokenColorPicker` saved as `<mark class="mighty-press-highlight" data-color="{key}" style="background-color: var(--mighty-press-color-{key});">` (format `mighty-press/highlight`; custom colors as a literal value). `global.scss` keeps the text color and adds slight padding and rounding at (0,2,0). **No highlight** removes it.
- **Link:** a URL field (Enter or the link button applies; empty removes) and a **New tab** checkbox, saved as WordPress's own `core/link` format (`target="_blank" rel="noreferrer noopener"` for new tabs).
- **Color:** the same `TokenColorPicker` as the Colors panel. A token is saved as `<span class="mighty-press-color" data-color="{key}" style="color: var(--mighty-press-color-{key});">`, so the text follows later palette changes. A custom color is saved as a literal `color:` value. **Default color** removes it.
- Markup is plain `span`/`strong`/`em`/`s` with inline styles (`color`, `font-size`, `text-decoration`, including `var()` and `clamp()`) that `wp_kses_post` keeps, so it renders the same for users without `unfiltered_html`, and needs no front-end CSS.
- It never takes focus from the text, and it goes away when the selection collapses.

### 6.7 Backgrounds: gradients, textures, fixed image and parallax

Section, Row and Column share one background (`@mixin background-layers` in `src/styles/_background.scss`, variables `--mighty-press-{block}-*`). Add-on blocks can use `BackgroundPanel` and `backgroundClasses()` with the same rules in their map. Sections are full bleed by default (`align: full`), with content held to the content width. On top of the background color and image, the Background panel adds:

- **Layers, bottom to top:** background color, image, gradient (all on the section itself), overlay (`::before`), texture (`::after`), content. Instance CSS sets the gradient and image settings as variables (`--mighty-press-section-gradient`, `--mighty-press-section-image`, `-image-position`, `-image-size`, `-image-repeat`), and `style.scss` combines them into two background layers. The gradient layer is always `100% 100%`, so image size and repeat only affect the image. The section declares every one of these variables with a default, so nested sections don't inherit them.
- **Gradient:** `TokenGradientPicker`: the gradient tokens as swatches, then **Custom gradient**, which opens WordPress's gradient editor (stops, angle, linear or radial, and the theme's own gradients). A custom gradient is saved as a literal string (`{ custom }`, at most 400 characters, the generator's limit for any custom value). Gradients with transparent stops tint the image or color underneath.

- **Texture:** `dots`, `grid`, `lines` (diagonal), `crosshatch`, `grain`. Drawn on the section's `::after` (above the overlay on `::before`, below the content) as a CSS `mask-image` over a layer filled with **Texture color** (default `currentColor`, so it follows the text color), at **Texture opacity** (default 0.15) and **Texture scale** (tile size in px, default 24). The patterns are gradients or an inline SVG in `src/blocks/section/style.scss`; masks only use alpha, so the `#000` in them isn't a design color. Instance CSS only sets `--mighty-press-section-texture-{color,opacity,size}`, never `url()`.
- **Your own texture** (`texture: custom`, `textureImage { id, url }`): an uploaded image used as the mask, so only its alpha counts and it is painted in the texture color. PNG with transparency, or SVG where the site already allows SVG uploads (MightyPress never enables them). Instance CSS sets `--mighty-press-{block}-texture-image: url(…)` through the generator's `image` rule.
- **Parallax** (`parallax`, needs an image, ignored with `fixed`): the image position follows the block through the viewport with a scroll-driven animation (`animation-timeline: view()`). Browsers without it, visitors who prefer reduced motion, and sites with animations off (6.16) get a still image. It moves only when the image is taller than the block at cover size.
- **Fixed while scrolling** (`fixed`, needs an image): `background-attachment: fixed`, so the page scrolls past the image. iOS Safari can't render this properly, so it falls back to a normal scrolling image there (`@supports (-webkit-touch-callout: none)`).
- The state classes (`has-overlay`, `has-texture has-texture-{key}`, `has-fixed-background`, `has-parallax`) come from `Render::background_classes()` and its twin `backgroundClasses()` in `src/utils/wrapper.js`. Both check the texture against the same list (`BACKGROUND_TEXTURES`). Their rules use `:where()` to stay at (0,2,0)-level specificity.
- A new texture adds its key to both lists, an option in `BackgroundPanel`, and a `has-texture-{key}` rule that sets `--mighty-press-texture`.

### 6.8 Saved block styles

A block style is a named, reusable set of a block's style attributes ("Card", "Ghost button"), so a look is defined once and changed everywhere.

- **Where styles live:** per block name, from the theme file's `blockStyles` and saved on the site (option `mighty_press_block_styles`, site wins on the same key). `Block_Styles::all()` lists them; the editor gets them as `window.mightyPress.blockStyles` in the `mighty-press/block-styles` data store.
- **A block opts in** with its `blockStyle` attribute (every MightyPress block has it). Before render (`render_block_data`), the style's attributes are merged **under** the block's own (`Block_Styles::merge()`, twin `mergeStyle()` in `src/utils/block-styles.js`, shared cases in `tests/fixtures/block-styles.json`): objects merge key by key (groups, devices, box sides), while a token-or-custom value, a list or a scalar is one value and is never mixed. The block's own values win. Instance CSS is generated from the merged attributes, so nothing else changes.
- **In the editor,** an `editor.BlockEdit` wrapper gives the block's edit() the merged attributes, so controls show the effective values, and strips values equal to the style's before saving (`subtractStyle()`), so the block keeps following the style for anything it doesn't change.
- **A style never holds** identity, content, semantics or raw CSS: `Block_Styles::EXCLUDE` (`uniqueId`, `anchor`, `blockStyle`, `customCss`, `content`, `text`, `url`, `opensInNewTab`, `rel`, `level`, `tagName`, `columns`, `align`, …).
- **UI:** a **Block style** panel at the top of every Style tab (added by `InspectorTabs`, so blocks do nothing extra): pick a style; **Save as a style** (moves the block's look into a new style); **Update style** (pushes this block's changes into the style for every block); **Delete style** (site styles only, two clicks). Saving needs `edit_theme_options`, through `POST`/`DELETE /mighty-press/v1/block-styles`.
- A block pointing at a deleted style keeps rendering with its own values.

---
### 6.9 Block bindings (dynamic content)

MightyPress blocks use WordPress's Block Bindings API, so dynamic content works the core way and every registered source (core's or an add-on's) works on them.

- **Bindable attributes** (`Blocks\Bindings::ATTRIBUTES`, through the `block_bindings_supported_attributes_{block}` filter, WordPress 6.9+): Heading `content`, Text `content`, Button `text` and `url`. New content blocks add theirs to that list (Image: `url`, `alt`, `id`).
- **Stored in** the block's `metadata.bindings` (core shape: `{ attribute: { source, args } }`). Core resolves bindings before render and merges them into `$attributes`, so `render.php` needs nothing extra but must escape every bindable attribute as usual. The stored attribute is the fallback when the source returns `null`.
- **Sources:** core's `core/post-data`, `core/post-meta`, `core/term-data`, and MightyPress's `mighty-press/post` (6.11) and `mighty-press/site` (`args.key`: `name`, `description`, `url`, `year`). Add-ons add site fields with the `mighty_press_site_fields` filter (values must be public: they are printed into the editor) or register their own source with `register_block_bindings_source()` plus `registerBlockBindingsSource()` in JS.
- **UI:** core's Attributes panel in the block sidebar connects and disconnects fields; the canvas shows the bound value. Every bindable rich-text attribute's `RichText` passes `identifier="{attribute}"`, so core locks it while bound to a read-only source.
- On WordPress before 6.9 the binding is ignored and the stored value renders.
### 6.10 Custom HTML attributes

Every block's Advanced tab has **HTML attributes**: name/value rows stored as `htmlAttributes: [ { name, value } ]`, so scripts and assistive technology can hook into blocks without custom code.

- **Allowed names** (`Render::HTML_ATTRIBUTE_NAME`, twin `HTML_ATTRIBUTE_NAME` in `src/utils/wrapper.js`): `data-*`, `aria-*`, `role`, `title`, `lang`, `dir` (`ltr`, `rtl`, `auto`), `tabindex` (`-1`, `0`). Event handlers, `style`, `class`, `id`, `href` and everything else are dropped, so no capability check is needed. Values are strings of at most 500 characters, escaped by `get_block_wrapper_attributes()`.
- Applied by `Render::wrapper()` after the block's own attributes, which they never replace. Shared cases: `tests/fixtures/html-attributes.json`.
- **Editor:** only `data-*` is applied to the canvas (`aria-*` and `role` would change how the editor itself is announced). The control flags a name that isn't allowed.
- Not part of saved block styles (`Block_Styles::EXCLUDE`). Use it for hooks and accessibility, never for styling.
### 6.11 Query Loop

Lists of posts use **core's Query Loop** (`core/query` + `core/post-template`) with MightyPress blocks inside; MightyPress doesn't ship its own loop block. Core keeps post type, taxonomy, author, sticky ("featured"), order, per page, pagination and the grid/list layout.

- **Filters** (`Blocks\Query_Loop`) live in the Query Loop's `query` attribute under `mightyPress`: `meta` (up to 5 conditions `{ key, compare, value, type }`, all must match), `orderByMeta` (`{ key, type }`, direction from core's Order; posts without the field are kept), and `after` / `before` (publish date range). Dates may be absolute (`2026-12-31`) or relative (`today`, `tomorrow`, `yesterday`, `now`, `+3 days`, `-1 month`), in the site's time zone; a whole day (`2026-12-31`, `today`) includes all of it.
- `Query_Loop::args()` turns them into `WP_Query` args for the front end (`query_loop_block_query_vars`) and the editor preview (core sends extra query keys to REST; `rest_{post_type}_query`), so both match. Invalid values are dropped one by one; meta keys starting with `_` (protected) are ignored.
- **UI:** a **More filters** panel on the Query Loop block (hidden when it inherits the template's query).
- **Term field:** `termMeta` (`{ taxonomy, key, compare, value, type }`, same rules as a meta condition) keeps posts in terms of that taxonomy whose term meta matches. `Query_Loop::term_meta_clause()` validates it; the matching terms (up to 200) are looked up with `get_terms()` and added to `tax_query` (no matching term: no posts). The panel lists the post type's taxonomies.
- `match: "any"` joins the conditions with OR instead of AND. `featured: true` keeps posts whose `mighty_press_featured` meta is on; that flag is a **Featured** toggle in the post sidebar for every post type except posts (which have core's Sticky).
- Add-ons add controls to the panel with `QueryFiltersFill` (fill props `{ settings, save }`) and apply them in the `mighty_press_query_args` filter (3.5).
- **Post source** `mighty-press/post` (`args.field`: `title`, `excerpt`, `date`, `link`, `author`, `image`): the current post in a loop (`postId` context), otherwise the post being viewed. Same visibility rule as core's sources (public or readable, not password-protected).

### 6.12 Conditional visibility

Every MightyPress-powered block can carry `visibility.conditions`, set under **Visibility → Show only when**. All set conditions must hold; otherwise the block renders nothing at all (checked in `pre_render_block` by `Blocks\Conditions`, so hidden content never reaches the page).

| Key | Holds when |
|---|---|
| `from`, `until` | Now is on or after `from` / on or before `until`. `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM`, site time zone; a whole day counts all of it |
| `presets` | The active style preset (4.4) is one of these keys |
| `user` | `in`: a logged-in visitor; `out`: a logged-out one |
| `option` | A switch is on (`key`) or off (`!key`). Switches come from add-ons through the `mighty_press_visibility_options` filter: `key => { label, callback }` |

- Malformed or unknown conditions are ignored; they never hide a block.
- In the editor the block stays visible and editable, marked with an amber left edge.
- Full-page caches serve what they cached: a date or switch condition changes what is cached only when the cache expires. Say so where it matters.

### 6.13 Icons

Icons come from one bundled set, `schema/icons.json`, built by `npm run icons` (`scripts/icons.cjs`) from `@wordpress/icons` (GPL, like this plugin). Attributes store the icon **key**; keys are a public contract and are never renamed.

- Output is inline SVG sized `1em` and colored with `currentColor`, so icons follow the text size and color. PHP `Blocks\Icons::svg()` and JS `iconMarkup()` produce byte-identical markup (fixture `tests/fixtures/icons.json`).
- Icons are decorative (`aria-hidden`) unless the block gives them a label, e.g. an icon-only Button's `iconLabel`.
- Pick icons with the shared `IconPicker`; render them in the editor with `MightyIcon`.
- No uploaded SVGs: their markup can't be trusted.

### 6.14 Content and interactive blocks

Blocks that move, open or switch follow one set of rules (Image, Card, Icon, Icon List, Tabs, Accordion, Progress, Testimonial, Slider, Marquee, Live Indicator).

- **Work without JavaScript.** Use native HTML where it exists (Accordion is `<details>`/`<summary>`; one-open-at-a-time is the `name` attribute). Where a script is needed, the no-JS page still shows all content: Tabs print every panel under its title, Slider is a scroll-snap row that swipes. Controls that only work with the script are hidden until it adds `is-ready`.
- **Follow WAI-ARIA patterns.** Tabs: `tablist`/`tab`/`tabpanel`, arrow keys, Home/End. Slider: a `region` with `aria-roledescription="carousel"`, labelled arrows and dots (`aria-current`), slides as `group`s. Progress: `role="progressbar"` with `aria-valuenow`/`aria-valuetext`. Ratings: `role="img"` with "Rated N out of 5".
- **Motion.** Every animation is off under `prefers-reduced-motion` (Marquee stops and wraps, its duplicate is hidden; Slider never autoplays; pulses and bar growth stand still). Autoplay always comes with a pause button and stops on hover and focus. Duplicated content for loops is `aria-hidden`.
- **Editor.** The editor shows the same markup with `is-editor` on the root; switching (active tab) and motion (marquee) are paused or driven by editor state, never by the front-end script. Items with a title (tab, accordion item) edit it in place. Every item must be reachable without List View: the Slider shows numbered slide buttons and working arrows under the track, scrolls to the slide holding the selection, and has a "Show all slides" view that stacks them (per-view columns) for editing. Editor views like this are local state, never attributes.
- **Structured data** is opt-in per block (Accordion's FAQ toggle prints `FAQPage` JSON-LD built from the rendered titles and answers, with HTML characters escaped).
- **Slide groups.** Slides can live in their own list: post type `mighty_press_slide` (one Slide block per post, `template_lock: insert`; not public, no URLs) with the taxonomy `mighty_press_slide_group`. A Slider with `source: "group"` renders the group's published slides by Order (`menu_order`), then newest first, until each slide's optional end date (`mighty_press_slide_until`, site time; a future publish date sets the start), at most 50 (`Slides::render_group()`, which also stops a slide from rendering its own group). In the editor these slides are controlled inner blocks: shown, never saved into the page, editing mode `disabled`, with a dashed accent outline and a "Slide group: name" tag; the controls offer "Edit slide N" and "Add slide to group" (a new slide opened that way joins the group). An empty or missing group prints nothing on the front end.
- Parent/child pairs pass settings down with block context (`mighty-press/accordionSingle`, `mighty-press/icon`), never by reading the parent in PHP.

### 6.15 Site parts and patterns

Headers, footers and templates are built in the Site Editor with the same blocks. MightyPress blocks work in template parts exactly as in posts (editor UI, instance CSS, front end), tested in `tests/e2e/site-editor.spec.js`.

- **Section position.** `sticky` (per device, `on`/`off`) pins a section to the top; `overlay` makes it take no space so the next section (a hero) starts underneath; both together pin it as `position: fixed`. The top offset adds the admin bar height. `backdropBlur` blurs what scrolls underneath. A small script adds `is-stuck` once the page has scrolled, for the "when scrolled" colors (`colors.stuckText`, `colors.stuckBackground`). The editor shows these sections in place.
- **Brand** reads the site logo, title and tagline from the site settings; never store them in the block. The logo's alt text is empty when the title is shown next to it.
- **Dark mode toggle** prints nothing when the site has no dark mode, and is a real `<button>` with `aria-pressed` driven by `window.mightyPressScheme` (4.5).
- **Navigation** stays core's Navigation block. With global styles on (4.6), its links use `color.heading` / `color.primary` and its mobile overlay and submenus use the page colors (`Global_Styles::NAVIGATION_CSS`).
- **Patterns** live in `patterns/{slug}.php`, each returning `title`, `description`, `keywords`, `categories` and a compact block tree (`[ name, attributes, children ]`, short names get `mighty-press/`). `Patterns::serialize()` builds the markup with core's `serialize_blocks()`, so encoding is never hand-written. All text is translatable; every MightyPress block has a fixed `uniqueId` prefixed `p-` (the editor re-keys duplicates on insert). Patterns use tokens only, so they follow any site's look. The e2e test inserts every pattern and fails on any invalid block.

### 6.16 Effects and motion

Motion is decoration: it never hides content, always respects `prefers-reduced-motion`, and the site can turn it off (`settings.animations`, Settings → MightyPress → Allow animations, default on). With animations off, the server prints no hover, entrance or animated-effect classes; the reveal script is not loaded.

- **Hover** (`motion.hover`, every block, Advanced → Motion): `lift`, `grow`, `glow`, `dim`. Also on keyboard focus inside (`:focus-within`). Movement (lift, grow) only under `prefers-reduced-motion: no-preference`; shadow and filter changes always.
- **Entrance** (`motion.entrance`, `motion.delay` 0–3000 ms): `fade`, `fade-up`, `fade-down`, `fade-left`, `fade-right`, `zoom`. Blocks start hidden only under `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`; `build/motion.js` (handle `mighty-press-motion`, enqueued by `Render::motion_classes()` only on pages that use it) adds `is-visible` with an IntersectionObserver, once. Entrances use `opacity`, `translate` and `scale`; hover uses `transform`, `box-shadow` and `filter`, so the two never overwrite each other. The editor shows blocks still.
- **Section effect layers** (`effect.layer`: `glow`, `aurora`, `beams`, `particles`; `color`, `color2`, `opacity`, `animate`, `speed`): one `aria-hidden` element above the overlay and below the texture and content, pure CSS gradients. Animated layers move slowly and loop seamlessly; the editor shows them still.
- **Shape dividers** (`dividers.top|bottom`: `shape`, `color`, `height` per device, `flip`): SVG paths from `schema/dividers.json` (viewBox `0 0 1200 120`, stretched), the top one turned over. Default color is `color.background`, matching a plain section next to it. Shape keys are public contract.
- Lists live twice and are tested for parity: `Render::HOVER_EFFECTS`, `ENTRANCES`, `EFFECT_LAYERS` and the same names in `src/utils/wrapper.js` (`tests/js/motion.test.mjs`).

### 6.17 Block transforms

Heading, Text and Buttons convert to and from their core counterparts with the block switcher (`transforms` in each block's `index.js`, helpers exported from the editor library, `src/utils/transforms.js`):

- `core/heading` ↔ Heading (content, level, text alignment, anchor); `core/paragraph` ↔ Text (content, alignment, anchor); `core/paragraph` and Text → Heading; Heading → Text.
- `core/buttons` ↔ Buttons, each `core/button` ↔ Button (text, URL, new tab, rel, anchor); a single `core/button` → Buttons.
- Core's text alignment lives in `style.typography.textAlign` (older versions: `textAlign` or `align`, still read). It becomes the desktop value of the responsive `textAlign`; going back, the desktop value is used. Other styling resets to defaults in either direction.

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

- Color tokens meet WCAG AA contrast for their intended pairings. The settings page checks the pairings live, light and dark (4.5).
- Interactive blocks (tabs, accordions) are keyboard-operable with correct ARIA.
- Headings keep a real heading level. The visual style preset is separate from the semantic level.

### 8.5 Performance budget

- Front-end CSS for a typical page is under 30 KB (gzipped).
- No front-end JavaScript unless a block needs interaction. When it does, use the Interactivity API or a small vanilla script that loads only for that block.

### 8.6 Releases and updates

- A pushed `v*` tag builds `mighty-press.zip` and publishes a GitHub Release (CI); pre-release tags (`-alpha`, `-beta`, `-rc`) are marked as such.
- Installed sites update from those releases (`MightyPress\Updater`): the plugin header's `Update URI: https://github.com/{owner}/{repo}` makes WordPress ask `update_plugins_github.com`, which answers with the newest non-draft release newer than the installed version that has a `mighty-press.zip` asset. Lookups are cached for 6 hours (1 hour after a failure) and cleared after an update.
- Private repositories need `MIGHTY_PRESS_GITHUB_TOKEN` (read access to contents) in `wp-config.php`; it's sent to the GitHub API only, including when the asset is downloaded. `MIGHTY_PRESS_UPDATE_REPO` overrides the repository; `MIGHTY_PRESS_UPDATE_PRERELEASES` forces pre-releases on or off (default: on only when the installed version is a pre-release).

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
