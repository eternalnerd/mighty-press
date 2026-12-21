# Changelog

All notable changes to this plugin are recorded here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).
Sections used: **Added**, **Changed**, **Deprecated**, **Removed**, **Fixed**, **Security**, **Breaking** (attribute or token changes that need a migration), and **Design standard** (edits to [docs/DESIGN-STANDARD.md](docs/DESIGN-STANDARD.md)).

## [Unreleased]

## [0.1.0-alpha.6] - 2026-12-21

### Added
- **Slide groups**: a Slides menu in wp-admin with Slide groups, so slides can be reused. Set a Slider's **Slides** to "From a slide group" to show that group's published slides in their Order, each until its optional end date. In the editor they show read-only with a dashed outline and a group tag, with **Edit slide** and **Add slide to group** links; the page saves only which group. (2026-12-21)
- Slider in the editor: numbered buttons (and the arrows, when on) jump to any slide, selecting a block on another slide (e.g. from List View) scrolls to it, and **Show all slides** stacks every slide for editing. The view isn't saved. (2026-12-20)

### Breaking
- Slider: new attributes `source` (`inner` | `group`, default `inner`) and `slideGroup` (term ID). Existing sliders are unchanged. (2026-12-21)

### Design standard
- v0.29: 6.14 Slide groups: the slide post type and taxonomy, order and end date, how group slides render and how the editor shows them. (2026-12-21)
- v0.28: 6.14 Editor: every item of a block must be reachable without List View; editor-only views are local state, never attributes. (2026-12-20)

## [0.1.0-alpha.5] - 2026-12-19

### Added
- Text toolbar: **highlight** selected words with a token or custom background color, and **link** them (with an option to open in a new tab). (2026-12-11)
- Settings → MightyPress: a **Dark colors** grid (no JSON needed for dark mode) and a live **contrast check** that shows WCAG ratios for text, headings, links and buttons, light and dark, as you type. (2026-12-11)
- Fonts: add a **Google font by name** (weights, italics, character sets). The files are downloaded once and served from your site, so visitors never connect to Google. (2026-12-11)
- Editor: **Preview dark colors** in the Options menu shows the dark scheme while you edit. (2026-12-11)
- Block transforms: switch core Heading, Paragraph and Buttons to MightyPress Heading, Text and Buttons and back, keeping text, links, level and alignment. (2026-12-11)
- Quick settings pop-up: drag it by its header, move it to the **left** of blocks (remembered), and on full-width sections it sits beside the content instead of over the edge. (2026-12-11)
- Layout guides: hovering a section, row or column shades its padding and gaps and shows its name and size. (2026-12-11)
- Query Loop: **Filter by a term field**: only posts in categories, tags or other terms whose custom field matches. (2026-12-11)
- Updates: sites update MightyPress from GitHub releases on the Plugins screen (private repositories need `MIGHTY_PRESS_GITHUB_TOKEN` in `wp-config.php`). (2026-12-11)
- Developers: `schema/theme.schema.json` and `schema/overrides.schema.json` for editor validation of theme files and exports; `scripts/webpack-addon.cjs` for add-on builds with wp-scripts; a JSX example block in `examples/acme-notice`; `npm run dev-site` builds a local WordPress + SQLite test site; CI now runs the browser tests; test posts are cleaned up after each run. (2026-12-11)
- Effects: Row and Column get the full **Background** panel (gradient, image, overlay, texture, fixed). Use **your own image as a texture**, and a gentle **Parallax** option for background images. Sections get **shape dividers** (wave, double wave, curve, slant, triangle, zigzag) top and bottom, and **background effects** (soft glows, aurora, light beams, particles) that can slowly move. (2026-12-11)
- Motion: every block's Advanced tab has a **Motion** panel: a hover effect (lift, grow, glow, dim) and an animation when it scrolls into view (fade, fade up/down/left/right, zoom) with a delay for staggering. Content is never hidden without JavaScript, nothing moves for visitors who prefer less motion, and **Settings → MightyPress → Allow animations** turns it all off site-wide. (2026-12-11)
- Site parts: Section can **stick to the top** (per device) with a background blur and its own colors once the page scrolls, or **overlay the next section** for a transparent header over a hero. New **Brand** block (site logo, title and tagline from your settings) and **Dark Mode Toggle** block. With "Use the tokens for the whole site" on, core's Navigation block follows the tokens, including its mobile menu and submenus. Tested in the Site Editor's template parts. (2026-12-11)
- Patterns: Hero, Feature grid, Call to action band, FAQ, Sticky header and Testimonials in a new MightyPress pattern category. They use tokens only, so they take on each site's look. (2026-12-11)
- New content blocks: **Image** (aspect ratio, radius, caption, link, glow), **Card** (image, heading, text, whole-card link, vertical or horizontal), **Icon** and **Icon List**, **Tabs** (keyboard support; tabs above or beside), **Accordion** (one open at a time, optional FAQ data for search engines), **Progress** (goal meter with label and "$750 / $1,000"), **Testimonial** (quote, name, role, photo, star rating), **Slider** (swipeable slides with arrows, dots, loop, autoplay with pause), **Marquee** (scrolling ticker) and **Live Indicator** (pulsing dot or equalizer bars). Everything works without JavaScript where possible and stands still for visitors who prefer reduced motion. (2026-12-11)
- Show only when: every block's Visibility panel can limit it to a date and time range, logged-in or logged-out visitors, certain style presets, or a switch an add-on provides (such as "on air"). Hidden blocks send no markup. (2026-12-11)
- Button: icons (before or after the text, or icon-only with a screen reader label), Small / Medium / Large sizes, and a Link button in the block toolbar. (2026-12-11)
- Icon set: 83 icons bundled with the plugin, inline SVG that follows the text color and size. (2026-12-11)
- Query Loop: **Match any** condition, **Featured only** with a new Featured toggle in the sidebar of pages and custom post types, and a slot add-ons can fill with their own filters. Extension API 1.1.0 adds `mighty_press_icon()` and the `mighty_press_visibility_options` filter. (2026-12-11)
- Extension API 1.0.0 for add-on plugins: `mighty_press_register_block()` registers a block with its own style map, and it then behaves like a MightyPress block: tokens, Inspector tabs and quick settings pop-up, per-device CSS, saved block styles, custom HTML attributes and custom CSS. Add-ons can also extend Query Loop filters with the `mighty_press_query_args` filter. See standard 3.5 and the example add-on in `examples/acme-notice`. (2026-12-11)
- Theme file: a theme can ship `mighty-press.json` with its tokens, style presets, settings and web fonts. Every site running the theme gets that look without importing anything; site settings still go on top. (2026-12-10)
- Style presets: switch the whole look of a site between complete token sets (Settings → MightyPress). Themes can ship presets, and you can save the current look as your own. (2026-12-10)
- Dark mode: add dark colors under `schemes.dark` and the site follows the visitor's system setting (or starts light or dark, your choice), with no flash of the wrong colors. Visitors' own choice is remembered; `window.mightyPressScheme.toggle()` is ready for a toggle button. (2026-12-10)
- Color schemes for Section and Column: **Inverse** (dark on a light page, light on a dark one), **Light**, **Dark** or any named scheme you define, such as a brand-colored band. Everything inside follows, including gradients. (2026-12-10)
- Web fonts: upload .woff2/.woff/.ttf/.otf files on Settings → MightyPress (or list them in the theme file) and MightyPress loads them everywhere, including the editor. Variable font weight ranges work. (2026-12-10)
- **Use the tokens for the whole site** setting: page background, text, links, headings, buttons and fonts follow the tokens, and core blocks (images, lists, quotes…) get the tokens as their color, gradient, font size, spacing and shadow choices. Off by default. (2026-12-10)
- Derived colors: after picking a color token, an **Opacity** slider makes a softer version of it ("accent at 16%") that still follows palette, preset and dark mode changes. Color tokens can also be built with `color-mix()` for site-wide tints. (2026-12-10)
- Post lists: core's Query Loop gets a **More filters** panel: custom field conditions ("event date on or after today"), sorting by a custom field, and a publish date range with relative dates (`today`, `-1 month`). The editor preview matches the page. A new **Post** binding source fills MightyPress Heading, Text and Button inside the loop with each post's title, excerpt, date, link, author or featured image URL. (2026-12-11)
- Custom HTML attributes: every block's Advanced tab can add `data-*`, `aria-*`, `role`, `title`, `lang`, `dir` and `tabindex` attributes for scripts and accessibility. Anything else (event handlers, `style`…) is dropped. (2026-12-11)
- Dynamic content: Heading, Text and Button can show values from the post (date, link, custom fields), the term, or the site (title, tagline, home URL, current year) through WordPress block bindings (6.9+). Connect them in the block sidebar's Attributes panel. Add-ons can add site fields with the `mighty_press_site_fields` filter. (2026-12-10)
- Saved block styles: style a block, then **Save as a style** (e.g. "Card", "Ghost button") in the new **Block style** panel at the top of the Style tab. Pick it on any other block of that type; **Update style** changes every block using it at once, and a block's own changes still win. Themes can ship block styles in `mighty-press.json`. (2026-12-10)
- Settings export/import now includes saved presets, the active preset and settings. (2026-12-10)

### Breaking
- Font faces accept `unicodeRange`. New Query Loop setting `query.mightyPress.termMeta`. New rich-text format `mighty-press/highlight` (`<mark class="mighty-press-highlight">`). New plugin header `Update URI` (WordPress no longer looks for MightyPress updates on WordPress.org). (2026-12-11)
- New common attribute `motion` on every block (extension API 1.2.0); Row and Column get `background`; Section gets `dividers` and `effect`; `background.parallax`, `background.textureImage` and texture `custom`. New site setting `animations`. Section's background CSS moved into a shared mixin (output unchanged). (2026-12-11)
- Section: new attributes `sticky`, `stickyOffset`, `overlay`, `backdropBlur`, `colors.stuckText`, `colors.stuckBackground`. New blocks `brand` and `scheme-toggle`. (2026-12-11)
- New blocks and their attributes (see `docs/design-guide.json`): image, card, icon, icon-list, icon-list-item, tabs, tab, accordion, accordion-item, progress, testimonial, slider, slide, marquee, live-indicator. Their names, attributes and class names are now public contract. (2026-12-11)
- Button: new attributes `size`, `icon`, `iconPosition`, `iconLabel`; its text is now wrapped in `.mighty-press-button__text` in the markup. Every block: `visibility.conditions`. (2026-12-11)
- Token values may carry `alpha` (`{ "token": "color.accent", "alpha": 16 }`). Additive; existing content is unchanged. New attribute `scheme` on Section and Column, and `blockStyle` on every block. New attribute `htmlAttributes` on every block (2026-12-11).

### Changed
- Custom CSS is now stripped for users without `unfiltered_html` on add-on blocks too, and saved block styles work on any MightyPress-powered block. (2026-12-11)
- Bound Heading, Text and Button text is now read-only in the editor canvas (it could be typed over before). (2026-12-11)
- Settings → MightyPress placeholders and "changed" dots compare against the theme and preset, not just the plugin's base values. (2026-12-10)

### Fixed
- The plugin zip now includes the `patterns/` folder; installed sites had no MightyPress patterns before. (2026-12-11)
- `npm run dev-site` on a new site activated only the SQLite plugin (its activation redirect ended the script), so MightyPress was inactive and every CI browser test failed. It now activates SQLite silently and fails if any plugin stays inactive; the CI e2e job also stops after 30 minutes. (2026-12-14)
- Quick settings: selecting a block again could close its pop-up and show the sidebar instead when the editor was slow (the block read a stale "sidebar open" state). (2026-12-14)

### Design standard
- v0.27: 4.5 dark colors and contrast check on the settings page, editor dark preview; 4.7 Google Fonts and `unicodeRange`; 6.4 side, drag and full-width anchoring; 6.5 hover overlay; 6.6 highlight and link; 6.11 term-field filter; new 6.17 Block transforms and 8.6 Releases and updates; 3.4 standalone schemas; 3.5 `webpack-addon.cjs` and the JSX example. (2026-12-11)
- v0.26: 6.7 now covers Row and Column, custom textures and parallax; new 6.16 Effects and motion; 3.5 API 1.2.0 (`motion` common attribute, `BackgroundPanel`, `MotionPanel`, `backgroundClasses`). (2026-12-11)
- v0.25: new 6.15 Site parts and patterns (Section position, Brand, dark mode toggle, Navigation colors, pattern files). (2026-12-11)
- v0.24: new 6.14 Content and interactive blocks (no-JS fallbacks, ARIA patterns, motion rules, editor behaviour, opt-in structured data). (2026-12-11)
- v0.23: new 6.12 Conditional visibility and 6.13 Icons; 6.11 match any, Featured flag, add-on slot; 3.5 API 1.1.0. (2026-12-11)
- v0.22: new 3.5 Extension API (add-on blocks): PHP functions, stable JS exports, common attributes, rules for add-on blocks; semver for the API. (2026-12-11)
- v0.16: 4.4 token layers (base, theme file, preset, site) and settings; new 4.5 Color schemes and dark mode, 4.6 Global styles sync, 4.7 Web fonts; `scheme` attribute in 5.4; naming for the theme file, filter and page attribute. (2026-12-10)
- v0.17: 5.1 token values take `alpha` (derived colors). (2026-12-10)
- v0.18: new 6.8 Saved block styles; `blockStyle` attribute; theme file `blockStyles`. (2026-12-10)
- v0.19: new 6.9 Block bindings. (2026-12-10)
- v0.20: new 6.10 Custom HTML attributes; `htmlAttributes` in 5.4. (2026-12-11)
- v0.21: new 6.11 Query Loop; `mighty-press/post` source; RichText `identifier` rule in 6.9. (2026-12-11)
- v0.15: 9 is now the full roadmap (Phases 2–6: theming foundation, extension API and dynamic content, content blocks, Site Editor, effects); site-specific features go in companion plugins. (2026-12-10)

## [0.1.0-alpha.4] - 2026-12-09

### Added
- GitHub Releases: pushing a version tag (`v*`) builds the plugin and publishes a release with `mighty-press.zip` attached and that version's CHANGELOG notes. Versions with a suffix (`-alpha.4`) are marked as pre-releases. (2026-12-09)
- Design guide for theme migrations: `docs/design-guide.json` describes every token (value, CSS variable and role), text style, block, attribute (shape, allowed values, CSS it writes) and the block markup format, with JSON Schemas to validate a token override file and each block's attributes, plus a step-by-step procedure for rebuilding an existing theme's design on MightyPress. Give it to another project or agent. It ships inside the plugin zip too. Regenerate with `npm run guide`; `npm test` fails if it's out of date. (2026-12-09)
- Section gradients: pick a gradient built from your palette (brand, warm, dusk, glow, shade) or make your own with WordPress's gradient editor (as many color stops as you like, any angle, linear or radial). A gradient sits over the background image, so a shade or tint over a photo works too. (2026-12-09)
- Section textures: dots, grid, diagonal lines, crosshatch or grain over the section's background, with their own color, opacity and scale. Sections are already full bleed, so a color plus a texture runs edge to edge. (2026-12-09)
- Fixed section background image: turn on **Fixed while scrolling** and the page scrolls past the image. On iPhone and iPad the image scrolls normally, because Safari there can't do this. (2026-12-09)
- Extra-large text: type sizes `6xl` to `9xl` (up to 160px on desktop), text styles **Display large** and **Display extra large**, and a size picker in the text selection toolbar so a few words can be made huge without resizing the whole heading. (2026-12-09)
- Text selection toolbar: highlight words in a heading or text block to make just those bold, italic, underlined or struck through, or to color them with a theme color or a custom color. **Clear** removes it all. (2026-12-04)

### Changed
- Custom values in the CSS generator may now be up to 400 characters (was 200), so long multi-stop gradients fit. (2026-12-09)
- The quick settings pop-up now has its own look, a violet frame, a dot before the title and a violet active tab, so it's easy to tell apart from WordPress's sidebar. (2026-12-05)

### Breaking
- New tokens `size.text.6xl`–`9xl` and text styles `display-lg`, `display-xl`. New tokens `gradient.brand`, `warm`, `dusk`, `glow`, `shade`. New `background` attributes `gradient`, `texture`, `textureColor`, `textureOpacity`, `textureScale`, `fixed`. All additions; no migration needed. (2026-12-09)
- Section instance CSS now sets the background image, position, size and repeat as variables (`--mighty-press-section-image` and friends) instead of `background-image` and so on, so a gradient can layer over the image. Saved blocks look the same. Custom CSS that overrode `background-size` or `background-position` on a section with both an image and a gradient should now set the variables instead. (2026-12-09)

### Fixed
- WordPress 7.2: **Layout guides** showed two check marks and wasn't where the docs said. 7.2 moves every plugin's Options menu item under **View › Panels**; the item now shows one check mark there, and still works the same on earlier versions. (2026-12-09)
- The "Custom color" swatch showed as plain white instead of a rainbow. (2026-12-04)

### Design standard
- v0.10: added 6.6 Text selection toolbar. (2026-12-04)
- v0.11: 6.4 describes the pop-up's accent frame look. (2026-12-05)
- v0.12: 4.2 type scale up to `9xl`; 4.3 Display large and extra large; 5.x `background` texture and fixed attributes; 6.6 size picker; added 6.7 Section background gradients, textures and fixed image; gradient token category and defaults. (2026-12-09)
- v0.13: 6.5 says where Layout guides lives on WordPress 7.2+ and how its check mark adapts. (2026-12-09)
- v0.14: added 3.4 Design guide (`docs/design-guide.json`, generated, kept in sync by `npm test`); 3.3 lists it. (2026-12-09)

## [0.1.0-alpha.3] - 2026-12-04

### Added
- Layout guides: faint pastel outlines in the editor show each Section (edge and content width), Row and Column as dashed lines, and each Heading, Text and Buttons block as dotted lines, so you can check alignment. On by default; turn them off or on with **Layout guides** in the editor's Options (⋮) menu. Editor only. (2026-12-04)

### Breaking
- `width.content` and `width.wide` tokens now follow the theme's content and wide sizes (Twenty Twenty-Five: 645px / 1340px) instead of fixed 720px / 1200px, which remain as fallbacks. Sites that overrode them keep their values. (2026-12-04)
- Section content now defaults to the content width instead of the wide width, so it lines up with the post title. Existing sections without a content width set get narrower; pick **Wide** in Content width to restore them. (2026-12-04)

### Fixed
- Quick settings pop-up didn't open by itself when WordPress's settings sidebar was open, which it is by default. Now selecting a MightyPress block closes the sidebar and shows the pop-up, and the sidebar comes back when you select another kind of block or click away. Opening the sidebar yourself still turns the pop-up off until you use the cog or close the sidebar. (2026-12-04)

### Design standard
- v0.9: 4.2 widths follow the theme; Section content defaults to `width.content`. (2026-12-04)
- v0.8: added 6.5 Layout guides. (2026-12-04)
- v0.7: 6.4 pop-up takes over from the default sidebar and gives it back. (2026-12-04)

## [0.1.0-alpha.2] - 2026-12-04

### Added
- Quick settings pop-up: selecting a block opens its Content / Style / Advanced settings in a floating panel next to it, so the sidebar isn't needed. Toolbar cog to open or close it, pin to turn auto-open off, "Open in sidebar" to switch. It steps aside while you type and when a sidebar is open. (2026-12-04)
- Playwright editor and front-end tests (`npm run test:e2e`) against a running WordPress: shared library loads once, all blocks register, sidebar tabs, swatch → token attribute + live instance CSS, duplicate → new uniqueId, device switcher, saved post renders instance CSS on the front end, settings page. (2026-11-23)
- `npm run deploy:dev`: builds, uploads and activates the plugin on a dev WordPress through wp-admin, then checks the editor serves the new build. (2026-12-04)

### Fixed
- Spacing under toggles and help text in block settings. (2026-12-04)

### Changed
- Shared Inspector components, hooks and helpers now load once as one editor script (`mighty-press-editor`, `window.mightyPress.editor`) instead of being bundled into every block. Block editor scripts went from ~25 KB to 2–6.5 KB each; editor JS for all eight blocks from ~200 KB to ~58 KB. (2026-11-23)
- `window.mightyPress` token data is now merged into the object instead of replacing it. (2026-11-23)

### Design standard
- v0.6: added 6.4 Quick settings pop-up. (2026-12-04)
- v0.5: blocks import shared editor code only from `@mighty-press/editor` (8.2); added `src/editor/` and `tests/e2e/` to the directory layout; `useMightyBlockProps()` moved to `src/editor/block-props.js`. (2026-11-23)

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
