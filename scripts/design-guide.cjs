/**
 * Builds docs/design-guide.json: a machine-readable guide for rebuilding an
 * existing theme's design on MightyPress (tokens + blocks).
 *
 * Token values, block attributes, style maps and limits are read from the
 * plugin's own files, so the guide can't drift from the code. The prose
 * (roles, hints, procedure) lives here. `npm test` fails if the committed
 * file is out of date; regenerate with `npm run guide`.
 */
const fs = require( 'node:fs' );
const path = require( 'node:path' );

const ROOT = path.join( __dirname, '..' );
const OUT = path.join( ROOT, 'docs', 'design-guide.json' );

const read = ( file ) =>
	JSON.parse( fs.readFileSync( path.join( ROOT, file ), 'utf8' ) );

/* Limits mirrored from the code (checked by tests/js/design-guide.test.mjs) */

const FLUID = { minViewport: 360, maxViewport: 1280 }; // Tokens\Compiler::FLUID_*
const CUSTOM_MAX = 400; // generator sanitizeValue()
const TOKEN_VALUE_MAX = 300; // Tokens\Compiler::sanitize_value()
const MEDIA = {
	desktop: null,
	tablet: '@media (max-width:1024px)',
	mobile: '@media (max-width:767px)',
};
const TEXTURES = [ 'dots', 'grid', 'lines', 'crosshatch', 'grain' ];
// Render::HOVER_EFFECTS, Render::ENTRANCES, Render::EFFECT_LAYERS
const HOVER_EFFECTS = [ 'lift', 'grow', 'glow', 'dim' ];
const ENTRANCES = [
	'fade',
	'fade-up',
	'fade-down',
	'fade-left',
	'fade-right',
	'zoom',
];
const EFFECT_LAYERS = [ 'glow', 'aurora', 'beams', 'particles' ];
const DIVIDERS = Object.keys( require( '../schema/dividers.json' ).shapes );
const SECTION_TAGS = [
	'section',
	'div',
	'header',
	'footer',
	'main',
	'aside',
	'article',
];
const BUTTON_VARIANTS = [ 'fill', 'outline', 'text' ];
const DARK_MODES = [ 'off', 'system', 'light', 'dark' ]; // Tokens\Compiler::DARK_MODES
// MIGHTY_PRESS_API_VERSION (includes/api.php) and Registry::COMMON_ATTRIBUTES.
const API_VERSION = '1.2.0';
const COMMON_ATTRIBUTES = [
	'uniqueId',
	'anchor',
	'customCss',
	'blockStyle',
	'htmlAttributes',
	'visibility',
	'spacing',
	'motion',
];
// Blocks\Query_Loop::POST_FIELDS
const POST_FIELDS = [ 'title', 'excerpt', 'date', 'link', 'author', 'image' ];
// Blocks\Bindings::ATTRIBUTES
const BINDABLE = {
	'mighty-press/heading': [ 'content' ],
	'mighty-press/text': [ 'content' ],
	'mighty-press/button': [ 'text', 'url' ],
	'mighty-press/image': [ 'url', 'alt', 'caption', 'href' ],
};

/* Hand-written knowledge ------------------------------------------------- */

const CATEGORY_INFO = {
	color: {
		describe:
			'Solid colors. Any CSS color (hex, rgb(), hsl(), oklch()). Keys ending in -hover are the hover state of the key before it.',
		editor: 'Color pickers show these swatches first, then Custom.',
	},
	gradient: {
		describe:
			'Full CSS gradient strings. Build them from color variables (var(--mighty-press-color-*)) so they follow palette changes.',
		editor: 'Section > Background > Gradient swatches.',
	},
	font: {
		describe:
			'Font family stacks. MightyPress does not load font files: the theme (theme.json fontFace, or @font-face) must load any web font named here.',
		editor: 'Typography > Font family.',
	},
	size: {
		describe:
			'size.text is the type scale. Each step is {min, max} in rem: min applies at a 360px viewport, max at 1280px, fluid in between (clamp). Equal min and max gives a fixed size.',
		editor: 'Typography > Size slider and the text selection toolbar size picker.',
	},
	leading: {
		describe: 'Line heights (unitless).',
		editor: 'Typography > Line height.',
	},
	weight: {
		describe: 'Font weights (100-900).',
		editor: 'Typography > Weight.',
	},
	tracking: {
		describe: 'Letter spacing (em).',
		editor: 'Typography > Letter spacing.',
	},
	space: {
		describe:
			'Spacing scale (rem). Keys are numbers on a 0.25rem grid (space.4 = 1rem). Used for padding, margin, gaps, spacer height, min height.',
		editor: 'Spacing sliders.',
	},
	radius: { describe: 'Corner radii.', editor: 'Border > Radius.' },
	shadow: { describe: 'Box shadows.', editor: 'Border > Shadow.' },
	width: {
		describe:
			'Layout widths. content and wide follow the active theme layout (theme.json settings.layout) with a fallback; only override them with fixed values if the theme sets none.',
		editor: 'Section > Content width.',
	},
};

const COLOR_ROLES = {
	primary: 'Main brand color: fill buttons, links, focus rings, key accents.',
	'primary-hover':
		'Primary on hover and press; usually a darker shade of primary.',
	secondary:
		'Second brand color: alternate sections, secondary emphasis, gradient partner.',
	'secondary-hover': 'Secondary on hover and press.',
	accent: 'Small highlights: eyebrows, badges, icons, gradient glow.',
	heading: 'Heading text; also the usual dark section background.',
	text: 'Body text.',
	'text-muted': 'Secondary text: captions, meta, helper text.',
	background: 'Page background.',
	surface: 'Subtle panels: cards, alternating light sections.',
	'surface-alt': 'Stronger surface than surface: table stripes, wells.',
	border: 'Dividers and borders.',
	success: 'Success state.',
	warning: 'Warning state.',
	danger: 'Error and destructive state.',
	white: 'Pure white (text on dark or photo backgrounds). Keep #ffffff.',
	black: 'Pure black (overlays). Keep #000000.',
};

const GRADIENT_ROLES = {
	brand: 'Primary to secondary, diagonal. Hero and call-to-action backgrounds.',
	warm: 'Accent to primary, diagonal.',
	dusk: 'Secondary to heading, top to bottom. Dark sections.',
	glow: 'A soft radial accent glow; transparent elsewhere, so the background color shows through.',
	shade: 'Transparent to dark at the bottom. Text legibility over photos.',
};

// Shared attribute descriptions by path; "block:path" overrides one block.
const ATTRS = {
	uniqueId:
		'Stable instance id, ^[a-z0-9-]{4,32}$, unique within the post. Without it the block gets no instance CSS on the front end (the editor assigns one when the post is opened and saved). Generate 8 random lowercase hex characters.',
	anchor: 'HTML id (sanitized with sanitize_title).',
	htmlAttributes:
		'Extra HTML attributes on the block wrapper, as [{ "name": "data-track", "value": "hero" }]. Allowed names: data-*, aria-*, role, title, lang, dir (ltr|rtl|auto), tabindex (-1|0); anything else is dropped. Values are escaped; at most 500 characters. Never replaces class or id. Use for scripts and accessibility, not styling.',
	blockStyle:
		"Key of a saved block style for this block (theme file blockStyles or saved on the site). The style's attributes are merged under the block's own before render, so changing the style restyles every block using it; the block's own values win.",
	customCss:
		'Raw CSS; the word "selector" is replaced by the instance selector. Only kept when the saving user has unfiltered_html; prefer real attributes.',
	content:
		'Rich text HTML (inline only: strong, em, a, s, u, span, br). Filtered with wp_kses_post. See textFormats for colored and sized words.',
	level: 'Semantic heading level 1-6. Visual size comes from typography.preset, not the level.',
	text: 'Button label (plain text; strong and em allowed).',
	url: 'Link URL.',
	opensInNewTab: 'Open the link in a new tab (adds target and rel).',
	rel: 'Extra rel values.',
	variant:
		'fill: primary background, white text. outline: primary border and text, fills on hover. text: link-style, no padding-inline.',
	tagName: 'Wrapper element.',
	scheme: "Color scheme: inverse (the opposite of the page: dark on a light page, light on a dark one), light, dark, or a key of the schemes tokens. The block and everything inside it use that scheme's colors and gradients, with the scheme background and text color as defaults.",
	align: 'Block alignment. Sections default to full (edge to edge); content stays at innerWidth.',
	'section:innerWidth': 'Max width of the section content (tokens: width.*).',
	minHeight: 'Minimum height, e.g. {"custom":"80vh"} for a hero.',
	'section:verticalAlign':
		'Vertical position of the content when minHeight is taller than it.',
	'column:verticalAlign': 'Vertical position of the column content.',
	'row:verticalAlign': 'Align columns in the row.',
	columns: 'Number of columns (1-6). Used by the "equal" layout.',
	layout: 'Column layout per device. equal: `columns` equal columns; stack: one column; two: two per row; a-b(-c): fractional widths, e.g. 1-2 = 33/67.',
	columnGap: 'Space between columns.',
	rowGap: 'Space between wrapped rows.',
	gap: 'Space between buttons.',
	justify: 'Horizontal alignment of the buttons.',
	height: 'Spacer height.',
	textAlign: 'Text alignment.',
	width: 'Button width.',
	shadow: 'Box shadow.',
	'typography.preset':
		'Named text style (textStyles key). Defaults: heading h{level}, text body, button button. Other typography keys override the preset one property at a time.',
	'typography.family': 'Font family.',
	'typography.size': 'Font size.',
	'typography.weight': 'Font weight.',
	'typography.lineHeight': 'Line height.',
	'typography.letterSpacing': 'Letter spacing.',
	'typography.transform': 'Text transform.',
	'colors.text': 'Text color.',
	'colors.background': 'Background color.',
	'colors.link': 'Color of links inside the block.',
	'colors.border': 'Border color.',
	'colors.textHover': 'Text color on hover.',
	'colors.backgroundHover': 'Background color on hover.',
	'colors.borderHover': 'Border color on hover.',
	'spacing.padding': 'Inner spacing.',
	'spacing.margin': 'Outer spacing.',
	'border.width': 'Border width (custom only, e.g. "1px").',
	'border.style': 'Border style.',
	'border.color': 'Border color.',
	'border.radius':
		'Corner radius. Box keys map to corners: top=top-left, right=top-right, bottom=bottom-right, left=bottom-left.',
	'background.image':
		'Background image {id, url}. id is the media library attachment id (0 if none).',
	'background.position': 'Image position.',
	'background.size': 'Image size.',
	'background.repeat': 'Image repeat.',
	'background.fixed':
		'Fixed while scrolling: the image stays put and the page scrolls past (scrolls normally on iOS). Needs an image.',
	'background.gradient':
		'Gradient layer painted over the image (tokens: gradient.*, or a custom CSS gradient).',
	'background.overlayColor':
		'Color overlay over image and gradient (::before). Default opacity 0.5.',
	'background.overlayOpacity': 'Overlay opacity 0-1.',
	'background.texture':
		'Pattern drawn over the overlay (::after); "custom" uses background.textureImage.',
	'background.textureColor': 'Texture color (default: the text color).',
	'background.textureOpacity': 'Texture opacity 0-1 (default 0.15).',
	'background.textureScale': 'Texture tile size in px (default 24).',
	'motion.hover':
		'Hover (and keyboard focus inside) effect: lift (up 4px with shadow.lg), grow (scale 1.03), glow (primary-colored glow) or dim. Off when the site turns animations off; no movement under reduced motion.',
	'motion.entrance':
		'Animation when the block first scrolls into view: fade, fade-up, fade-down, fade-left (comes from the right), fade-right (from the left) or zoom. Needs JavaScript (never hidden without it); skipped under reduced motion or when the site turns animations off.',
	'motion.delay':
		'Entrance delay in ms (0–3000), to stagger blocks side by side.',
	'background.parallax':
		'The image drifts as the block scrolls through the view (scroll-driven CSS; still in browsers without it and under reduced motion). Ignored when background.fixed is on.',
	'background.textureImage':
		'Your own texture image { id, url } for background.texture "custom": its alpha is painted in the texture color and repeated at texture scale.',
	'dividers.top.shape':
		'Top shape divider: one of schema/dividers.json shapes, drawn turned over.',
	'dividers.bottom.shape':
		'Bottom shape divider: one of schema/dividers.json shapes.',
	'dividers.top.flip': 'Mirror the top divider sideways.',
	'dividers.bottom.flip': 'Mirror the bottom divider sideways.',
	'dividers.top.color':
		'Top divider color (default color.background: match the section above).',
	'dividers.bottom.color':
		'Bottom divider color (default color.background: match the section below).',
	'dividers.top.height': 'Top divider height (default 60px), per device.',
	'dividers.bottom.height':
		'Bottom divider height (default 60px), per device.',
	'effect.layer':
		'Decorative background effect: glow, aurora, beams or particles.',
	'effect.color': 'First effect color (default color.primary).',
	'effect.color2': 'Second effect color (default color.accent).',
	'effect.opacity': 'Effect strength, 0–1 (default 0.6).',
	'effect.animate':
		'Move slowly and endlessly (off under reduced motion or when the site turns animations off).',
	'effect.speed': 'Seconds per animation cycle, 5–120 (default 24).',
	'visibility.hideOnDesktop': 'Hide above 1024px.',
	'visibility.hideOnTablet': 'Hide from 768px to 1024px.',
	'visibility.hideOnMobile': 'Hide below 768px.',
	'visibility.conditions':
		'Render the block only when every set condition holds (checked on the server; nothing is sent otherwise): { "from": "YYYY-MM-DD[THH:MM]", "until": "YYYY-MM-DD[THH:MM]" (site time zone; a whole day counts all of it), "presets": [ style preset keys ], "user": "in" | "out", "option": "switch-key" or "!switch-key" (switches add-ons register with mighty_press_visibility_options) }. Full-page caches keep what they cached.',
	'card:url':
		'Link for the whole card (an overlay link; links and buttons inside stay clickable).',
	'card:linkLabel':
		'Accessible name of the card link, e.g. "Read: Summer festival".',
	'card:orientation':
		'vertical (stacked, default) or horizontal (side by side; the first child takes 40%), per device.',
	'card:gap': 'Space between the blocks in the card.',
	'card:verticalAlign':
		'Cross-axis alignment of the children: top, center, bottom or stretch.',
	'image:id':
		'Attachment id; the front end prints wp_get_attachment_image() (srcset, lazy loading) in sizeSlug.',
	'image:url': 'Image URL (from the media library or external; bindable).',
	'image:alt': 'Alternative text; empty for decorative images.',
	'image:caption': 'Caption (inline HTML: strong, em, a).',
	'image:href': 'Link URL for the image.',
	'image:sizeSlug':
		'Registered image size to print (thumbnail, medium, large, full…).',
	'image:aspectRatio':
		'auto (original) or a ratio such as 16/9, per device; the image is cropped by object-fit.',
	'image:objectFit':
		'cover (fill and crop, default) or contain (fit inside).',
	'image:width':
		'Width of the figure, e.g. {"custom":"320px"} or a width token; max-width stays 100%.',
	'image:align': 'left, center, right, wide or full.',
	'image:glow.color':
		'Glow color (a drop-shadow that follows the image outline, transparent PNGs included). Setting it turns the glow on.',
	'image:glow.size': 'Glow blur radius in px (0–120, default 24).',
	'colors.caption': 'Caption text color.',
	'icon:icon': 'Icon key (see icons).',
	'icon:label':
		'Accessible name; empty = decorative. Required when the icon links.',
	'icon:url': 'Link URL.',
	'icon:size': 'Icon size in px (8–320, default 48).',
	'icon:shape':
		'none, circle, rounded or square background shape behind the icon.',
	'icon:justify': 'left, center or right, per device.',
	'colors.icon': 'Icon color.',
	'colors.iconHover': 'Icon color on hover (linked icons).',
	'icon-list:icon':
		'Icon key for every item (see icons); items can override it.',
	'icon-list:layout':
		'vertical (one per line, default) or inline (in a wrapping row), per device.',
	'icon-list:gap': 'Space between items.',
	'icon-list:iconSize':
		'small, medium (default) or large, relative to the text.',
	'icon-list-item:text': 'Item text (inline HTML).',
	'icon-list-item:icon':
		"Icon key for this item only; empty uses the list's icon.",
	'tabs:orientation':
		'horizontal (tabs above, default) or vertical (tabs beside the panels), per device.',
	'tabs:justify': 'Tab alignment: left, center, right or stretch.',
	'tabs:gap': 'Space between the tab list and the panels.',
	'colors.tab': 'Tab text color.',
	'colors.tabActive': 'Active tab text color.',
	'colors.indicator': 'Active tab underline (or side line) color.',
	'tab:title': 'Tab title (inline HTML: strong, em).',
	'accordion:single':
		'true: opening one item closes the others (details name attribute).',
	'accordion:faqSchema':
		'true: print FAQPage structured data from the titles and contents.',
	'accordion:iconStyle': 'chevron (default), plus (turns into ×) or none.',
	'accordion:gap': 'Space between items.',
	'colors.title': 'Item title color.',
	'colors.titleBackground': 'Item title background.',
	'accordion-item:title': 'Item title or question (inline HTML: strong, em).',
	'accordion-item:open': 'Open when the page loads.',
	'progress:label': 'Label above the bar (also its accessible name).',
	'progress:value': 'Current value (0 or more; the bar stops at max).',
	'progress:max': 'Goal or maximum (default 100).',
	'progress:format':
		'percent (default), value ("prefix value suffix / prefix max suffix") or none.',
	'progress:prefix': 'Text before numbers in value format, e.g. "$".',
	'progress:suffix': 'Text after numbers in value format, e.g. " listeners".',
	'progress:height': 'Bar height in px (2–64, default 12).',
	'progress:animate':
		'Grow the bar on load (off under prefers-reduced-motion).',
	'colors.bar': 'Bar color.',
	'colors.track': 'Track (empty part) color.',
	'testimonial:quote': 'The quote (inline HTML).',
	'testimonial:name': 'Name of the person.',
	'testimonial:role': 'Role, company or place.',
	'testimonial:imageId': 'Photo attachment id (printed as thumbnail).',
	'testimonial:imageUrl': 'Photo URL (used without an id, or as fallback).',
	'testimonial:rating': 'Stars 1–5; 0 hides them.',
	'testimonial:layout':
		'stacked (default) or side (photo and name beside the quote from 768px).',
	'testimonial:textAlign':
		'left, center or right, per device (also aligns stars and author).',
	'colors.name': 'Name color.',
	'colors.rating': 'Star color.',
	'slider:label':
		'Accessible name of the carousel region (default "Slides").',
	'slider:source':
		'"inner" (default): the Slide blocks inside. "group": the published slides of `slideGroup`, edited under Slides in wp-admin (inner blocks are ignored and not saved).',
	'slider:slideGroup':
		'Term ID of the Slide group (taxonomy mighty_press_slide_group) used when source is "group".',
	'slider:perView': 'Slides visible at once, 1–6, per device.',
	'slider:gap': 'Space between slides.',
	'slider:arrows': 'Show previous/next buttons.',
	'slider:dots': 'Show one dot per slide.',
	'slider:autoplay': 'Seconds per slide; 0 (default) is off.',
	'slider:loop': 'After the last slide go back to the first.',
	'colors.controls': 'Arrow icon and dot color.',
	'colors.controlsBackground': 'Arrow button background.',
	'slide:verticalAlign': 'Content alignment: top, center or bottom.',
	'slide:minHeight': 'Minimum slide height.',
	'marquee:items': 'Text items (plain text, one per entry).',
	'marquee:separator': 'dot (default), star, line or none.',
	'marquee:speed': 'Seconds per loop, 5–300 (default 30); higher is slower.',
	'marquee:direction': 'left (default) or right.',
	'marquee:pauseOnHover': 'Stop while the pointer is over it.',
	'marquee:gap': 'Space between items.',
	'colors.separator': 'Separator color.',
	'live-indicator:label': 'Badge text, e.g. Live or On air.',
	'live-indicator:indicator': 'dot (default) or bars.',
	'live-indicator:animate':
		'Pulse or move the bars (still under reduced motion).',
	'live-indicator:size': 'Indicator size in px, 4–64.',
	'section:sticky':
		'Stick to the top while scrolling, per device: on or off.',
	'section:stickyOffset':
		'Distance from the top when stuck (added to the admin bar).',
	'section:overlay':
		'Take no space; the next section starts underneath (transparent header over a hero). With sticky: fixed.',
	'section:backdropBlur':
		'Blur what scrolls underneath a sticky or overlay section, 1–40 px.',
	'colors.stuckText':
		'Text color once the page has scrolled and the section is stuck.',
	'colors.stuckBackground':
		'Background once the page has scrolled and the section is stuck.',
	'brand:glow.color':
		'Logo glow (drop-shadow) color; set to turn the glow on.',
	'brand:glow.size': 'Logo glow blur radius in px (0–80, default 16).',
	'brand:showLogo': 'Show the site logo (Site Editor / Customizer logo).',
	'brand:showTitle': 'Show the site title.',
	'brand:showTagline': 'Show the tagline.',
	'brand:linkHome': 'Link everything to the home page (rel=home).',
	'brand:layout': 'row (logo beside text, default) or column (logo above).',
	'brand:logoWidth': 'Logo width (default 48px).',
	'brand:gap': 'Space between logo and text.',
	'colors.tagline': 'Tagline color.',
	'scheme-toggle:label': 'Accessible label (default "Dark mode").',
	'scheme-toggle:showLabel':
		'Show the label next to the icon (otherwise screen readers only).',
	'scheme-toggle:size': 'Icon size in px, 12–64.',
	'scheme-toggle:colors.textHover': 'Icon color on hover.',
	'button:size': 'small, medium (default) or large: padding and font size.',
	'button:icon': 'Key of a bundled icon (see icons), shown inline as SVG.',
	'button:iconPosition': 'start (before the text) or end (after, default).',
	'button:iconLabel':
		'Accessible name for an icon-only button (no text). Ignored when the button has text.',
};

// Token category the editor offers for a value attribute.
const TOKEN_CATEGORY = {
	'typography.family': 'font',
	'typography.size': 'size.text',
	'typography.weight': 'weight',
	'typography.lineHeight': 'leading',
	'typography.letterSpacing': 'tracking',
	'spacing.padding': 'space',
	'spacing.margin': 'space',
	'border.radius': 'radius',
	'border.width': null,
	shadow: 'shadow',
	innerWidth: 'width',
	minHeight: 'space',
	columnGap: 'space',
	rowGap: 'space',
	gap: 'space',
	height: 'space',
	'background.gradient': 'gradient',
};

// Paths the editor edits per device (it writes the responsive form). Every
// other style value is edited once for all devices: give it plain.
const EDITOR_RESPONSIVE = new Set( [
	'spacing.padding',
	'spacing.margin',
	'border.radius',
	'typography.size',
	'textAlign',
	'layout',
	'columnGap',
	'rowGap',
	'gap',
	'justify',
	'width',
	'height',
	'innerWidth',
	'minHeight',
] );

const BLOCK_INFO = {
	section: {
		purpose:
			'Full-bleed page band: background color, image, gradient, overlay, texture; content held to a max width. The outermost block of every page area.',
		children:
			'Any blocks (usually heading, text, buttons, row, spacer, core/image).',
		markup: '<{tagName} class="mighty-press-section mighty-press-block-{id} alignfull has-…"><div class="mighty-press-section__inner">…children…</div></{tagName}>',
		componentDefaults: {
			'padding-block': 'space.16',
			'padding-inline': 'space.6',
			'content max-width': 'width.content',
			layout: 'flex column',
		},
	},
	row: {
		purpose: 'CSS grid of columns with per-device layouts.',
		children: 'Only mighty-press/column.',
		markup: '<div class="mighty-press-row …">…columns…</div>',
		componentDefaults: { 'column-gap': 'space.8', 'row-gap': 'space.8' },
	},
	column: {
		purpose:
			'One grid cell; also the card block (padding, background, border, radius, shadow).',
		children: 'Any blocks.',
		markup: '<div class="mighty-press-column …">…children…</div>',
		componentDefaults: { layout: 'flex column' },
	},
	heading: {
		purpose:
			'Heading with a semantic level and a separate visual text style.',
		children: null,
		markup: '<h{level} class="mighty-press-heading mighty-press-text-{preset} …">content</h{level}>',
		componentDefaults: {
			'text style': 'h{level}',
			color: 'inherited (set colors.text, or the theme heading color applies)',
		},
	},
	text: {
		purpose: 'Paragraph text with a text style.',
		children: null,
		markup: '<p class="mighty-press-text mighty-press-text-{preset} …">content</p>',
		componentDefaults: { 'text style': 'body', color: 'inherited' },
	},
	buttons: {
		purpose: 'Row of buttons.',
		children: 'Only mighty-press/button.',
		markup: '<div class="mighty-press-buttons …">…buttons…</div>',
		componentDefaults: { gap: 'space.3', wrap: true },
	},
	button: {
		purpose: 'Link styled as a button, in one of three variants.',
		children: null,
		markup: '<a class="mighty-press-button mighty-press-button--{variant} mighty-press-text-{preset} …" href="{url}">text</a> (a <span> when url is empty)',
		componentDefaults: {
			padding: 'space.3 space.6',
			'border-width': '2px',
			'border-radius': 'radius.md',
			'text style': 'button',
		},
	},
	accordion: {
		purpose:
			'Questions or sections that open and close (native <details>, no script). Optional one-open-at-a-time and FAQ structured data.',
		children: 'Only mighty-press/accordion-item.',
		markup: '<div class="mighty-press-accordion is-icon-{chevron|plus|none} …">…items…</div>[<script type="application/ld+json">FAQPage</script>]',
		componentDefaults: {
			gap: 'space.2',
			'item border': '1px color.border, radius.md',
			'title padding': 'space.4 space.5',
		},
	},
	'accordion-item': {
		purpose: 'One accordion item: a title and any blocks as the content.',
		children: 'Any blocks (the answer or section content).',
		markup: '<details class="mighty-press-accordion-item …" [name] [open]><summary class="mighty-press-accordion-item__title"><span class="mighty-press-accordion-item__label">title</span><svg/></summary><div class="mighty-press-accordion-item__content">…children…</div></details>',
		componentDefaults: {},
	},
	tabs: {
		purpose:
			'Content in tabs, one panel at a time (WAI-ARIA tabs with arrow keys; without JavaScript all panels show under their titles). Tabs above or beside the panels.',
		children: 'Only mighty-press/tab.',
		markup: '<div class="mighty-press-tabs …" data-mighty-press-tabs><div class="mighty-press-tabs__list" role="tablist"><button role="tab" …>title</button>…</div><div class="mighty-press-tabs__panels">…tabs…</div></div>',
		componentDefaults: {
			gap: 'space.4',
			'tab text':
				'color.text-muted; active color.heading with a color.primary line',
		},
	},
	tab: {
		purpose: 'One tab: its title (attribute) and any blocks as the panel.',
		children: 'Any blocks.',
		markup: '<div class="mighty-press-tab …" role="tabpanel" id aria-labelledby><p class="mighty-press-tab__title">title (no-JS only)</p>…children…</div>',
		componentDefaults: {},
	},
	progress: {
		purpose:
			'Progress bar or goal meter: value of a maximum, with a label and the percentage or "value / goal".',
		children: null,
		markup: '<div class="mighty-press-progress …"><div class="mighty-press-progress__header"><span class="mighty-press-progress__label"/><span class="mighty-press-progress__value"/></div><div class="mighty-press-progress__track" role="progressbar" aria-valuenow …><div class="mighty-press-progress__bar" style="width:N%"></div></div></div>',
		componentDefaults: {
			height: '12px',
			bar: 'color.primary',
			track: 'color.surface-alt',
			radius: 'radius.full',
		},
	},
	testimonial: {
		purpose:
			"A quote with the person's name, role, round photo and an optional 1–5 star rating.",
		children: null,
		markup: '<figure class="mighty-press-testimonial is-layout-{stacked|side} …">[rating]<blockquote class="mighty-press-testimonial__quote"><p>quote</p></blockquote><figcaption class="mighty-press-testimonial__author"><img class="mighty-press-testimonial__avatar"/><span class="mighty-press-testimonial__meta"><cite class="mighty-press-testimonial__name"/><span class="mighty-press-testimonial__role"/></span></figcaption></figure>',
		componentDefaults: {
			padding: 'space.8',
			background: 'color.surface',
			radius: 'radius.lg',
			stars: 'color.accent',
		},
	},
	slider: {
		purpose:
			'Slides in a sideways scroll-snap row (swipe/scroll without JavaScript), with arrows, dots, loop and optional autoplay that pauses on hover/focus, has a pause button and never runs under reduced motion.',
		children: 'Only mighty-press/slide.',
		markup: '<div class="mighty-press-slider …" role="region" aria-roledescription="carousel" data-mighty-press-slider data-autoplay data-loop><div class="mighty-press-slider__track" tabindex="0">…slides…</div><div class="mighty-press-slider__controls">prev, dots, next, pause</div></div>',
		componentDefaults: {
			'per view': '1',
			gap: 'space.4',
			controls: 'color.heading on color.background',
		},
	},
	slide: {
		purpose: 'One slide of a Slider; any blocks.',
		children: 'Any blocks.',
		markup: '<div class="mighty-press-slide …" role="group" aria-roledescription="slide">…children…</div>',
		componentDefaults: { radius: 'radius.lg' },
	},
	marquee: {
		purpose:
			'A ticker: text items scrolling continuously, with a separator; pauses on hover; stands still and wraps under reduced motion.',
		children: null,
		markup: '<div class="mighty-press-marquee is-direction-{left|right} is-separator-{dot|star|line|none} …"><div class="mighty-press-marquee__track"><ul class="mighty-press-marquee__group"><li class="mighty-press-marquee__item"/>…</ul><ul … aria-hidden="true">copy</ul></div></div>',
		componentDefaults: {
			duration: '30s per loop',
			gap: 'space.6',
			separator: 'color.primary',
		},
	},
	'live-indicator': {
		purpose:
			'A "Live" / "On air" badge with a pulsing dot or equalizer bars.',
		children: null,
		markup: '<div class="mighty-press-live-indicator is-indicator-{dot|bars} [is-animated] …"><span class="mighty-press-live-indicator__signal" aria-hidden="true"><span/>…</span><span class="mighty-press-live-indicator__label">label</span></div>',
		componentDefaults: {
			size: '10px',
			indicator: 'color.danger',
			label: 'bold, uppercase',
		},
	},
	brand: {
		purpose:
			'The site logo, title and tagline from the site settings, linked to the home page. For headers and footers.',
		children: null,
		markup: '<div class="mighty-press-brand is-layout-{row|column} [has-glow] …"><a class="mighty-press-brand__link" href="/" rel="home"><img class="mighty-press-brand__logo"/><span class="mighty-press-brand__text"><span class="mighty-press-brand__title"/><span class="mighty-press-brand__tagline"/></span></a></div>',
		componentDefaults: {
			'logo width': '48px',
			gap: 'space.3',
			title: 'font.heading, size.text-xl, 700, color.heading',
			tagline: 'size.text-sm, color.text-muted',
		},
	},
	'scheme-toggle': {
		purpose:
			'A button that switches light and dark colors (window.mightyPressScheme). Prints nothing when the site has no dark mode.',
		children: null,
		markup: '<button type="button" class="mighty-press-scheme-toggle …" aria-pressed="true|false" data-mighty-press-scheme-toggle><svg sun/><svg moon/><span class="mighty-press-scheme-toggle__label [is-visually-hidden]">label</span></button>',
		componentDefaults: { size: '1.25rem', radius: 'radius.full' },
	},
	card: {
		purpose:
			'A box of blocks (default: image, heading, text) with background, border, radius and shadow; stacked or side by side; optionally one link over the whole card.',
		children:
			'Any blocks. In side-by-side cards the first child (usually the image) takes 40% of the width.',
		markup: '<div class="mighty-press-card [has-link] …">…children…[<a class="mighty-press-card__link" href aria-label></a>]</div>',
		componentDefaults: {
			padding: 'space.6',
			gap: 'space.4',
			'border-radius': 'radius.lg',
			background: 'color.surface',
		},
	},
	image: {
		purpose:
			'Image with aspect ratio, fit, width, border, radius, shadow, glow (drop-shadow that follows the image shape), caption and link.',
		children: null,
		markup: '<figure class="mighty-press-image [align…] [has-glow] …">[<a class="mighty-press-image__link">]<img class="mighty-press-image__img" …>[</a>]<figcaption class="mighty-press-image__caption">…</figcaption></figure>',
		componentDefaults: {
			'object-fit': 'cover',
			caption: 'color.text-muted, size.text.sm, centered',
			glow: 'color.primary at 24px when only a size is set',
		},
	},
	icon: {
		purpose:
			'One icon from the bundled set (see icons), with an optional circle or square shape and a link.',
		children: null,
		markup: '<div class="mighty-press-icon-block is-shape-{shape} …"><span|a class="mighty-press-icon-block__inner"><svg class="mighty-press-icon" …></svg></span|a></div>',
		componentDefaults: {
			size: '48px',
			color: 'color.primary',
			'shape background': 'color.surface',
			'shape padding': '0.5em',
		},
	},
	'icon-list': {
		purpose:
			'List with an icon before each item (feature lists, checklists).',
		children: 'Only mighty-press/icon-list-item.',
		markup: '<ul class="mighty-press-icon-list …">…items…</ul>',
		componentDefaults: {
			icon: 'check',
			'icon color': 'color.primary',
			gap: 'space.2 (rows) space.6 (inline)',
		},
	},
	'icon-list-item': {
		purpose:
			'One Icon List item. Uses the list icon unless it sets its own.',
		children: null,
		markup: '<li class="mighty-press-icon-list-item …"><svg class="mighty-press-icon" …></svg><span class="mighty-press-icon-list-item__text">text</span></li>',
		componentDefaults: {},
	},
	spacer: {
		purpose: 'Empty vertical space.',
		children: null,
		markup: '<div class="mighty-press-spacer …"></div>',
		componentDefaults: { height: 'space.12' },
	},
};

/* Helpers ---------------------------------------------------------------- */

const num = ( n ) => {
	const s = n.toFixed( 4 ).replace( /\.?0+$/, '' );
	return s === '-0' ? '0' : s;
};

// Same formula as Tokens\Compiler::fluid().
function fluid( min, max ) {
	if ( Math.abs( max - min ) < 0.00001 ) {
		return num( min ) + 'rem';
	}
	const minVw = FLUID.minViewport / 16;
	const maxVw = FLUID.maxViewport / 16;
	const slope = ( max - min ) / ( maxVw - minVw );
	const intercept = min - slope * minVw;
	return `clamp(${ num( min ) }rem, ${ num( intercept ) }rem + ${ num(
		slope * 100
	) }vw, ${ num( max ) }rem)`;
}

const cssVar = ( dotted ) => '--mighty-press-' + dotted.replaceAll( '.', '-' );

function tokenEntries( prefix, node, roles = {} ) {
	const out = {};
	for ( const [ key, value ] of Object.entries( node ) ) {
		const name = `${ prefix }.${ key }`;
		if ( value && typeof value === 'object' && 'min' in value ) {
			out[ key ] = {
				min: value.min,
				max: value.max,
				css: fluid( value.min, value.max ),
				variable: cssVar( name ),
			};
		} else if ( value && typeof value === 'object' ) {
			Object.assign(
				out,
				Object.fromEntries(
					Object.entries( tokenEntries( name, value ) ).map(
						( [ k, v ] ) => [ `${ key }.${ k }`, v ]
					)
				)
			);
		} else {
			out[ key ] = {
				value,
				variable: cssVar( name ),
				...( roles[ key ] ? { role: roles[ key ] } : {} ),
			};
		}
	}
	return out;
}

function describe( block, attr ) {
	return ATTRS[ `${ block }:${ attr }` ] ?? ATTRS[ attr ] ?? null;
}

// JSON Schema for one leaf, before the responsive wrapper.
function leafSchema( rule ) {
	switch ( rule.type ) {
		case 'box':
			return { $ref: '#/definitions/box' };
		case 'corners':
			return { $ref: '#/definitions/box' };
		case 'image':
			return { $ref: '#/definitions/image' };
		case 'raw':
			if ( rule.enum ) {
				return { enum: rule.enum };
			}
			if ( rule.values ) {
				return { enum: Object.keys( rule.values ) };
			}
			return {
				type: 'number',
				minimum: rule.min,
				maximum: rule.max,
			};
		default:
			return { $ref: '#/definitions/tokenOrCustom' };
	}
}

const responsiveOf = ( schema ) => {
	const ref = schema.$ref?.replace( '#/definitions/', '' );
	if ( ref === 'tokenOrCustom' || ref === 'box' ) {
		return { $ref: `#/definitions/${ ref }PerDevice` };
	}
	return responsiveSchema( schema );
};

const responsiveSchema = ( schema ) => ( {
	anyOf: [
		schema,
		{
			type: 'object',
			minProperties: 1,
			additionalProperties: false,
			properties: Object.fromEntries(
				Object.keys( MEDIA ).map( ( d ) => [
					d,
					{ anyOf: [ schema, { type: 'null' } ] },
				] )
			),
		},
	],
} );

function shapeName( rule ) {
	if ( rule.type === 'raw' ) {
		if ( rule.enum || rule.values ) {
			return 'enum';
		}
		return 'number';
	}
	return (
		{
			box: 'box',
			corners: 'corners',
			image: 'image',
		}[ rule.type ] ?? 'tokenOrCustom'
	);
}

function leaf( block, rule ) {
	const out = {
		shape: shapeName( rule ),
		description: describe( block, rule.attr ),
	};
	if ( rule.type !== 'image' ) {
		out.perDevice = EDITOR_RESPONSIVE.has( rule.attr );
	}
	if (
		out.shape === 'tokenOrCustom' ||
		out.shape === 'box' ||
		out.shape === 'corners'
	) {
		const isColor = /colors\.|Color$/.test( rule.attr );
		out.tokens =
			rule.attr in TOKEN_CATEGORY
				? TOKEN_CATEGORY[ rule.attr ]
				: ( isColor && 'color' ) || null;
	}
	if ( rule.enum ) {
		out.values = rule.enum;
	}
	if ( rule.values ) {
		out.values = rule.values;
	}
	if ( rule.type === 'raw' && ! rule.enum && ! rule.values ) {
		out.min = rule.min;
		out.max = rule.max;
		if ( rule.unit ) {
			out.unit = rule.unit;
		}
	}
	out.css = {
		property: rule.property,
		...( rule.selector
			? { selector: `{instance}${ rule.selector }` }
			: {} ),
	};
	return out;
}

// Attributes that exist in block.json but produce no instance CSS.
function extraLeaves( name, attributes ) {
	const extra = {};
	if ( attributes.typography ) {
		extra[ 'typography.preset' ] = {
			shape: 'string',
			values: 'textStyles keys',
			description: describe( name, 'typography.preset' ),
		};
	}
	if ( attributes.background ) {
		extra[ 'background.texture' ] = {
			shape: 'enum',
			values: [ ...TEXTURES, 'custom' ],
			description: describe( name, 'background.texture' ),
			css: { class: 'has-texture has-texture-{value}' },
		};
		extra[ 'background.fixed' ] = {
			shape: 'boolean',
			description: describe( name, 'background.fixed' ),
			css: { class: 'has-fixed-background' },
		};
		extra[ 'background.parallax' ] = {
			shape: 'boolean',
			description: describe( name, 'background.parallax' ),
			css: { class: 'has-parallax' },
		};
	}
	if ( attributes.motion ) {
		extra[ 'motion.hover' ] = {
			shape: 'enum',
			values: HOVER_EFFECTS,
			description: describe( name, 'motion.hover' ),
			css: { class: 'has-hover-{value}' },
		};
		extra[ 'motion.entrance' ] = {
			shape: 'enum',
			values: ENTRANCES,
			description: describe( name, 'motion.entrance' ),
			css: { class: 'has-entrance has-entrance-{value}' },
		};
		extra[ 'motion.delay' ] = {
			shape: 'number',
			description: describe( name, 'motion.delay' ),
		};
	}
	if ( attributes.dividers ) {
		for ( const side of [ 'top', 'bottom' ] ) {
			extra[ `dividers.${ side }.shape` ] = {
				shape: 'enum',
				values: DIVIDERS,
				description: describe( name, `dividers.${ side }.shape` ),
			};
			extra[ `dividers.${ side }.flip` ] = {
				shape: 'boolean',
				description: describe( name, `dividers.${ side }.flip` ),
			};
		}
	}
	if ( attributes.effect ) {
		extra[ 'effect.layer' ] = {
			shape: 'enum',
			values: EFFECT_LAYERS,
			description: describe( name, 'effect.layer' ),
			css: { class: 'is-{value} (on .mighty-press-section__effect)' },
		};
		extra[ 'effect.animate' ] = {
			shape: 'boolean',
			description: describe( name, 'effect.animate' ),
		};
	}
	if ( attributes.visibility ) {
		for ( const device of [ 'Desktop', 'Tablet', 'Mobile' ] ) {
			extra[ `visibility.hideOn${ device }` ] = {
				shape: 'boolean',
				description: describe( name, `visibility.hideOn${ device }` ),
				css: {
					class: `mighty-press-u-hide-${ device.toLowerCase() }`,
				},
			};
		}
		extra[ 'visibility.conditions' ] = {
			shape: 'object',
			description: describe( name, 'visibility.conditions' ),
		};
	}
	return extra;
}

const SIMPLE_SCHEMA = {
	string: { type: 'string' },
	boolean: { type: 'boolean' },
	number: { type: 'number' },
};

function plainAttribute( blockName, key, def ) {
	const out = {
		shape: def.type === 'object' ? 'object' : def.type,
		description: describe( blockName, key ),
	};
	if ( def.default !== undefined ) {
		out.default = def.default;
	}
	if ( blockName === 'section' && key === 'tagName' ) {
		out.values = SECTION_TAGS;
	}
	if ( blockName === 'button' && key === 'variant' ) {
		out.values = BUTTON_VARIANTS;
	}
	if ( blockName === 'button' && key === 'size' ) {
		out.values = [ 'small', 'medium', 'large' ];
	}
	if ( blockName === 'button' && key === 'iconPosition' ) {
		out.values = [ 'start', 'end' ];
	}
	if ( key === 'icon' ) {
		out.values = 'a key of icons';
	}
	if ( key === 'level' ) {
		out.values = [ 1, 2, 3, 4, 5, 6 ];
	}
	if ( key === 'scheme' ) {
		out.values = 'inverse | light | dark | a schemes key';
	}
	if ( key === 'align' ) {
		out.values = [ 'wide', 'full', '' ];
	}
	return out;
}

function plainSchema( key, attr ) {
	if ( attr.values && Array.isArray( attr.values ) ) {
		return { enum: attr.values };
	}
	if ( key === 'scheme' ) {
		return { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' };
	}
	if ( key === 'uniqueId' ) {
		return { type: 'string', pattern: '^[a-z0-9-]{4,32}$' };
	}
	if ( key === 'htmlAttributes' ) {
		return {
			type: 'array',
			items: {
				type: 'object',
				required: [ 'name', 'value' ],
				additionalProperties: false,
				properties: {
					name: {
						type: 'string',
						pattern:
							'^(?:data-[a-z0-9][a-z0-9_.-]{0,63}|aria-[a-z]{1,32}|role|title|lang|dir|tabindex)$',
					},
					value: { type: 'string', maxLength: 500 },
				},
			},
		};
	}
	return SIMPLE_SCHEMA[ attr.shape ] ?? {};
}

// Nest dotted-path schemas into object schemas.
function nest( flat ) {
	const root = { type: 'object', properties: {} };
	for ( const [ dotted, schema ] of Object.entries( flat ) ) {
		const parts = dotted.split( '.' );
		let node = root;
		parts.forEach( ( part, i ) => {
			if ( i === parts.length - 1 ) {
				node.properties[ part ] = schema;
				return;
			}
			node.properties[ part ] ??= {
				type: 'object',
				additionalProperties: false,
				properties: {},
			};
			node = node.properties[ part ];
		} );
	}
	root.additionalProperties = false;
	return root;
}

function blocks() {
	const out = {};
	const dirs = fs.readdirSync( path.join( ROOT, 'src/blocks' ) ).sort();
	for ( const name of dirs ) {
		const meta = read( `src/blocks/${ name }/block.json` );
		const map = read( `schema/blocks/${ name }.json` );
		const info = BLOCK_INFO[ name ];
		if ( ! info ) {
			throw new Error( `design-guide: add BLOCK_INFO for "${ name }"` );
		}
		const attributes = {};
		const flatSchema = {};
		const covered = new Set();

		for ( const [ key, def ] of Object.entries( meta.attributes ) ) {
			const rules = map.rules.filter(
				( r ) => r.attr === key || r.attr.startsWith( key + '.' )
			);
			if ( rules.length ) {
				continue; // Described as leaves below.
			}
			if (
				[
					'typography',
					'background',
					'visibility',
					'motion',
					'colors',
					'spacing',
					'border',
				].includes( key )
			) {
				continue;
			}
			attributes[ key ] = plainAttribute( name, key, def );
			flatSchema[ key ] = plainSchema( key, attributes[ key ] );
			covered.add( key );
		}
		for ( const rule of map.rules ) {
			const item = leaf( name, rule );
			if ( meta.attributes[ rule.attr ]?.default !== undefined ) {
				item.default = meta.attributes[ rule.attr ].default;
			}
			attributes[ rule.attr ] = item;
			const schema = leafSchema( rule );
			flatSchema[ rule.attr ] =
				rule.type === 'image' ? schema : responsiveOf( schema );
		}
		for ( const [ key, item ] of Object.entries(
			extraLeaves( name, meta.attributes )
		) ) {
			attributes[ key ] = item;
			flatSchema[ key ] =
				item.shape === 'enum'
					? { enum: item.values }
					: SIMPLE_SCHEMA[ item.shape ];
		}
		for ( const [ key, item ] of Object.entries( attributes ) ) {
			if ( ! item.description ) {
				throw new Error(
					`design-guide: describe "${ name }:${ key }" in ATTRS`
				);
			}
		}

		out[ meta.name ] = {
			title: meta.title,
			purpose: info.purpose,
			parent: meta.parent ?? null,
			children: info.children,
			serialization: info.children
				? 'container: <!-- wp:NAME {attrs} -->children<!-- /wp:NAME --> (no HTML of its own between the comments)'
				: 'self-closing: <!-- wp:NAME {attrs} /-->',
			baseClass: map.base,
			renderedMarkup: info.markup,
			componentDefaults: info.componentDefaults,
			supportsAlign: meta.supports?.align ?? false,
			attributes,
			attributesSchema: nest( flatSchema ),
		};
	}
	return out;
}

/* The guide -------------------------------------------------------------- */

function build() {
	const pkg = read( 'package.json' );
	const tokens = read( 'tokens/base.json' );
	const standard = fs.readFileSync(
		path.join( ROOT, 'docs/DESIGN-STANDARD.md' ),
		'utf8'
	);
	const standardVersion = ( standard.match( /\*\*Status:\*\* (v[\d.]+)/ ) ||
		[] )[ 1 ];

	const categories = {};
	for ( const [ category, node ] of Object.entries( tokens ) ) {
		if ( category.startsWith( '$' ) || category === 'textStyles' ) {
			continue;
		}
		const info = CATEGORY_INFO[ category ];
		if ( ! info ) {
			throw new Error(
				`design-guide: add CATEGORY_INFO for "${ category }"`
			);
		}
		const roles = { color: COLOR_ROLES, gradient: GRADIENT_ROLES }[
			category
		];
		const entries = tokenEntries( category, node, roles );
		if ( roles ) {
			for ( const key of Object.keys( node ) ) {
				if ( ! roles[ key ] ) {
					throw new Error(
						`design-guide: add a role for ${ category }.${ key }`
					);
				}
			}
		}
		categories[ category ] = {
			description: info.describe,
			editor: info.editor,
			variable: `--mighty-press-${ category }-{key}`,
			reference: `{"token":"${ category }.{key}"}`,
			tokens: entries,
		};
	}

	return {
		$comment:
			'Generated by scripts/design-guide.cjs from tokens/base.json, src/blocks/*/block.json and schema/blocks/*.json. Do not edit by hand: run `npm run guide`.',
		guide: {
			name: 'MightyPress design guide',
			purpose:
				'Everything an agent or developer needs to rebuild an existing WordPress theme design on MightyPress: map the theme to design tokens (one JSON override file), then rebuild page content as MightyPress block markup.',
			plugin: 'mighty-press',
			pluginVersion: pkg.version,
			designStandard: standardVersion,
			humanReference:
				'docs/DESIGN-STANDARD.md (authoritative when this file and it disagree)',
			conventions:
				'Dotted paths ("colors.text") are attribute or token paths. {instance} is the instance selector `:root .{baseClass}.mighty-press-block-{uniqueId}`. JSON Schemas are draft-07; $ref targets are in /definitions.',
		},

		procedure: [
			{
				step: 1,
				name: 'Inventory the existing theme',
				do: 'Collect every design value the theme uses: theme.json settings (color.palette, color.gradients, typography.fontFamilies, typography.fontSizes, spacing.spacingSizes, shadow.presets, layout) and styles (elements h1-h6, link, button; blocks), plus style.css and any SCSS. Record each value with where it is used.',
				output: 'inventory (any format; not consumed by MightyPress)',
			},
			{
				step: 2,
				name: 'Map values to tokens',
				do: "For each category in tokens.categories, assign theme values to the existing keys by role (see each token's role). Reuse existing keys before adding new ones; add a key only for a value with a distinct role. Use mappingHints. Keep white and black. Values equal to the base need not be overridden. Style variants of the theme become presets; dark palettes become schemes.dark; colored bands (dark or brand backgrounds with their own text colors) become schemes.",
				output: 'deliverables.themeFile (a theme) or deliverables.tokenOverrides (one site)',
			},
			{
				step: 3,
				name: 'Map typography to text styles',
				do: 'Fill textStyles (display, h1-h6, lead, body, small, eyebrow, button) from the theme\'s heading and body styles, pointing at token paths. Add new text styles for recurring patterns the theme has (e.g. "quote", "price").',
				output: 'textStyles inside deliverables.tokenOverrides',
			},
			{
				step: 4,
				name: 'Keep what MightyPress does not own',
				do: 'List web fonts in the theme file fonts (MightyPress writes the @font-face rules; font tokens name the families). Turn on settings.globalStyles so the page, links, headings and core blocks use the tokens. Header, navigation, footer and templates stay in the theme (block theme template parts). Content types MightyPress has no block for use core blocks inside sections and columns (see unsupported).',
				output: 'deliverables.themeChanges',
			},
			{
				step: 5,
				name: 'Rebuild content as blocks',
				do: 'Rebuild each page or pattern as a tree of section > (heading | text | buttons > button | row > column > … | spacer | core blocks). Use token references everywhere a token fits; use {"custom": …} only for one-off values. Follow serialization rules; validate each block\'s attributes against blocks[NAME].attributesSchema.',
				output: 'deliverables.content',
			},
			{
				step: 6,
				name: 'Verify',
				do: 'Run the checks in verification.',
				output: 'a report of anything not reproduced (deliverables.gaps)',
			},
		],

		deliverables: {
			themeFile: {
				description:
					"For a theme: mighty-press.json in the theme root (a child theme's wins). MightyPress reads it as the token layer between its base and each site's overrides (base < theme tokens < active preset < site overrides), so every site with the theme gets its look without an import. presets are the theme's style variants (a site picks one in Settings > MightyPress); settings are defaults a site can change; font src paths are relative to the theme folder. Filter: mighty_press_theme.",
				schema: { $ref: '#/definitions/themeFile' },
				example: {
					tokens: {
						color: {
							primary: '#7a2e8f',
							'primary-hover': '#5f2370',
							'accent-soft':
								'color-mix(in srgb, var(--mighty-press-color-accent) 16%, transparent)',
						},
						font: {
							heading: "'Fraunces', Georgia, serif",
							body: "'Inter', system-ui, sans-serif",
						},
						schemes: {
							dark: {
								color: {
									background: '#0d0b14',
									text: '#e9e6f2',
									heading: '#ffffff',
									primary: '#c08bff',
								},
							},
							brand: {
								label: 'Brand band',
								'color-scheme': 'dark',
								color: {
									background: '#7a2e8f',
									text: '#ffffff',
									heading: '#ffffff',
								},
							},
						},
					},
					presets: {
						bright: {
							label: 'Bright',
							tokens: {
								color: {
									primary: '#e4572e',
									accent: '#ffc914',
								},
							},
						},
					},
					settings: { darkMode: 'system', globalStyles: true },
					blockStyles: {
						'mighty-press/column': {
							card: {
								label: 'Card',
								attributes: {
									colors: {
										background: { token: 'color.surface' },
									},
									spacing: {
										padding: {
											desktop: {
												top: { token: 'space.6' },
												right: { token: 'space.6' },
												bottom: { token: 'space.6' },
												left: { token: 'space.6' },
												linked: true,
											},
										},
									},
									border: {
										radius: {
											desktop: {
												top: { token: 'radius.lg' },
												right: { token: 'radius.lg' },
												bottom: { token: 'radius.lg' },
												left: { token: 'radius.lg' },
											},
										},
									},
									shadow: { token: 'shadow.sm' },
								},
							},
						},
						'mighty-press/button': {
							ghost: {
								label: 'Ghost button',
								attributes: {
									variant: 'outline',
									colors: {
										text: { token: 'color.white' },
										border: {
											token: 'color.white',
											alpha: 50,
										},
									},
								},
							},
						},
					},
					fonts: [
						{
							family: 'Fraunces',
							src: 'assets/fonts/fraunces.woff2',
							weight: '100 900',
							style: 'normal',
						},
						{
							family: 'Inter',
							src: 'assets/fonts/inter.woff2',
							weight: '100 900',
							style: 'normal',
						},
					],
				},
			},
			tokenOverrides: {
				description:
					'For one site (not a theme): one JSON file with only the token keys that differ from the layers below. Import it from Settings > MightyPress > Import a JSON export (replaces all current overrides), or paste the overrides object into the JSON editor on that page.',
				format: {
					plugin: 'mighty-press',
					version: pkg.version,
					overrides:
						'{ partial token tree, same shape as tokens/base.json }',
				},
				schema: { $ref: '#/definitions/tokenOverrides' },
				example: {
					plugin: 'mighty-press',
					version: pkg.version,
					overrides: {
						color: {
							primary: '#7a2e8f',
							'primary-hover': '#5f2370',
							heading: '#1b1530',
							'brand-sand': '#f3e9dc',
						},
						font: {
							heading: "'Fraunces', Georgia, serif",
							body: "'Inter', system-ui, sans-serif",
						},
						size: { text: { '4xl': { min: 2.25, max: 3.5 } } },
						radius: { md: '0.75rem' },
						textStyles: {
							h2: { weight: 'weight.semibold' },
							quote: {
								label: 'Quote',
								family: 'font.heading',
								size: 'size.text.2xl',
								weight: 'weight.regular',
								lineHeight: 'leading.snug',
							},
						},
					},
				},
			},
			content: {
				description:
					'Post or pattern content as serialized block markup (the post_content string). Insert with the block editor (Code editor view), wp_insert_post( wp_slash( … ) ), or as block patterns in the theme.',
			},
			themeChanges: {
				description:
					'Changes left in the theme: font loading, template parts, anything in unsupported. Remove theme CSS that styled the old content markup once pages use blocks.',
			},
			gaps: {
				description:
					'A list of theme features not reproduced, each with the reason and the closest workaround.',
			},
		},

		naming: {
			blockNamespace: 'mighty-press/',
			cssClass:
				'mighty-press-{block}, mighty-press-{block}__{element}, mighty-press-{block}--{modifier}',
			cssVariable: '--mighty-press-{category}-{key}',
			instanceClass: 'mighty-press-block-{uniqueId}',
			textStyleClass: 'mighty-press-text-{style}',
			utilityClass: 'mighty-press-u-{name}',
			note: 'The prefix is fixed; never rename it.',
		},

		breakpoints: {
			desktop: { range: '> 1024px', media: MEDIA.desktop },
			tablet: { range: '768px - 1024px', media: MEDIA.tablet },
			mobile: { range: '< 768px', media: MEDIA.mobile },
			inheritance:
				'Desktop is the base. A missing or null tablet/mobile value inherits from the next larger device.',
		},

		tokens: {
			overrideRules: [
				"Overrides are a partial tree merged key by key onto base (array_replace_recursive). Omit keys you don't change.",
				'Keys match ^[a-z0-9]+(-[a-z0-9]+)*$ (lowercase words with dashes, or numbers). Anything else is dropped.',
				`Values are strings (or numbers, or {min,max} for size.text) of at most ${ TOKEN_VALUE_MAX } characters, without ; { } < > \\ /* or expression(. Invalid values are dropped silently.`,
				'New keys are allowed in every category and appear in the editor pickers after the base keys.',
				'Values may reference other tokens with var(--mighty-press-…) (gradients do).',
				'A token can be removed only by overriding it; base keys always exist.',
				'Layers, lowest first: plugin base, theme file tokens, active preset, site overrides.',
				'schemes is reserved: it holds color schemes, not a token category (see definitions.tokenTree.properties.schemes and colorSchemes).',
			],
			fluidType: {
				formula:
					'clamp(min rem, (min - slope * minViewport/16) rem + slope*100 vw, max rem), slope = (max - min) / ((maxViewport - minViewport) / 16)',
				minViewport: FLUID.minViewport,
				maxViewport: FLUID.maxViewport,
				convertFromTheme:
					'theme.json fluid {min, max} in px or rem: convert to rem (px / 16). A fixed size: min = max.',
			},
			categories,
		},

		textStyles: {
			description:
				'Named presets bundling typography tokens. Each becomes variables (--mighty-press-text-{style}-{prop}) and a class (.mighty-press-text-{style}) that blocks add. Override a preset per site with a partial object (e.g. {"h2":{"weight":"weight.semibold"}}); add new presets with a label.',
			properties: {
				label: 'Name shown in the editor (new presets need one).',
				family: { css: 'font-family', tokens: 'font' },
				size: { css: 'font-size', tokens: 'size.text' },
				weight: { css: 'font-weight', tokens: 'weight' },
				lineHeight: { css: 'line-height', tokens: 'leading' },
				letterSpacing: { css: 'letter-spacing', tokens: 'tracking' },
				transform: {
					css: 'text-transform',
					values: [ 'none', 'uppercase', 'lowercase', 'capitalize' ],
				},
			},
			valueForm:
				'A token path ("size.text.4xl") becomes var(--mighty-press-size-text-4xl); an unknown path drops the property. Anything else is a literal CSS value (e.g. "1.05", "0.08em").',
			presets: tokens.textStyles,
		},

		valueShapes: {
			tokenOrCustom: {
				description:
					'A design value: {"token": "category.key"} (preferred; follows site changes) or {"custom": "CSS value"} (one-offs).',
				examples: [
					{ token: 'color.primary' },
					{ token: 'color.accent', alpha: 16 },
					{ custom: '#1a2b3c' },
					{ custom: 'clamp(2rem, 5vw, 4rem)' },
				],
				rules: [
					'A token is written as var(--mighty-press-{path with dots as dashes}). The path is only shape-checked, so a typo produces an undefined variable.',
					`A custom value is at most ${ CUSTOM_MAX } characters, without ; { } < > \\ /* url( or expression(; otherwise it is dropped.`,
					'Numbers are accepted as custom values.',
					'alpha (integer 0-99, colors only) derives a translucent color from the token: color-mix(in srgb, var(--mighty-press-color-accent) 16%, transparent). Any other alpha is ignored.',
				],
			},
			responsive: {
				description:
					'{"desktop": V, "tablet": V|null, "mobile": V|null}. Recognized when every key is a device name. Plain V means all devices.',
				example: {
					desktop: { token: 'space.20' },
					mobile: { token: 'space.10' },
				},
				perDevice:
					"Each style attribute has perDevice. true: the editor edits it per device and writes this form (a plain value is read as desktop). false: the editor edits one value for all devices, so give a plain value; a responsive value still renders on the front end but the editor can't edit it.",
			},
			box: {
				description:
					'{"top","right","bottom","left": tokenOrCustom, "linked": boolean}. Missing sides produce no CSS. linked only affects the editor (one value for all sides).',
				example: {
					top: { token: 'space.8' },
					right: { token: 'space.6' },
					bottom: { token: 'space.8' },
					left: { token: 'space.6' },
					linked: false,
				},
			},
			corners: {
				description:
					'A box whose sides are corners: top=top-left, right=top-right, bottom=bottom-right, left=bottom-left.',
			},
			image: {
				description:
					'{"id": attachment id (0 if not in the media library), "url": absolute or root-relative URL}.',
			},
			enum: {
				description:
					'One of the listed values (for a values map, the keys). Anything else produces no CSS.',
			},
			number: {
				description:
					'A number between min and max (inclusive). Out of range produces no CSS.',
			},
		},

		blocks: blocks(),

		bindings: {
			description:
				"Dynamic content through WordPress's Block Bindings API (WordPress 6.9+). A bound attribute is replaced by the source's value at render and in the editor canvas; the stored attribute is the fallback when the source returns nothing.",
			bindable: BINDABLE,
			sources: {
				'mighty-press/site': {
					args: '{ "key": "name" | "description" | "url" | "year" | key added with the mighty_press_site_fields filter }',
				},
				'mighty-press/post': {
					args: `{ "field": ${ POST_FIELDS.map( ( f ) => `"${ f }"` ).join( ' | ' ) } }`,
					note: 'The current post in a Query Loop, otherwise the post being viewed. date uses the site date format; image is the featured image URL.',
				},
				'core/post-data': {
					args: '{ "field": "date" | "modified" | "link" }',
				},
				'core/post-meta': {
					args: '{ "key": "meta_key" } (meta registered with show_in_rest)',
				},
				'core/term-data': {
					args: '{ "field": "id" | "name" | "link" | … }',
				},
			},
			example: {
				blockName: 'mighty-press/heading',
				attrs: {
					uniqueId: 'a1b2c3d4',
					content: 'Station name',
					metadata: {
						bindings: {
							content: {
								source: 'mighty-press/site',
								args: { key: 'name' },
							},
						},
					},
				},
			},
		},
		icons: {
			description:
				'Bundled icon set (from @wordpress/icons, GPL). Store the key; the block prints inline SVG sized 1em and colored with currentColor. Decorative unless the block gives it a label.',
			keys: Object.keys( require( '../schema/icons.json' ) ),
		},

		extensionApi: {
			description:
				'For features a general design plugin should not hold (a site-specific schedule, feed or player): build them as an add-on plugin whose blocks use the MightyPress style maps, CSS generator, shared attributes, Inspector tabs and tokens. Standard section 3.5 is authoritative.',
			version: API_VERSION,
			stability:
				'semver: within a major version nothing listed in standard 3.5 is removed or changes meaning; everything else is internal',
			php: {
				'mighty_press_register_block( $path, $args )':
					'on init; registers block.json with a style map ($args["map"], default {dir}/style-map.json)',
				'mighty_press_block_wrapper( $block, $attributes, $extra )':
					'in render.php, on the outermost element',
				'mighty_press_generate_css( $map, $attributes, $id, $custom_css )':
					'instance CSS, byte-identical to the editor',
				'mighty_press_style_map( $name ) / mighty_press_is_block( $name )':
					'lookup',
				'mighty_press_tokens()': 'resolved token document',
				'mighty_press_icon( $key, $label )':
					'inline SVG for a bundled icon',
				'filter mighty_press_visibility_options':
					'switches for visibility.conditions.option: key => { label, callback }',
				'filter mighty_press_query_args( $args, $settings, $query )':
					'add-on Query Loop filters read their own keys from query.mightyPress',
			},
			js: 'window.mightyPress.editor (script handle mighty-press-editor): useMightyBlockProps( null, props ) uses the registered map; InspectorTabs, panels, fields and token controls as listed in standard 3.5',
			commonAttributes: COMMON_ATTRIBUTES,
			rules: [
				'own block namespace and CSS class prefix (mighty-press is reserved)',
				'dynamic blocks; save() returns null or InnerBlocks.Content',
				'style map "base" is the add-on class; component CSS at :root .{base} using --mighty-press-* tokens',
				'a style map that offers spacing needs spacing.padding / spacing.margin rules',
			],
			example: 'examples/acme-notice in the MightyPress repository',
		},

		queryLoop: {
			description:
				"Lists of posts use core's Query Loop (core/query + core/post-template) with MightyPress blocks inside, bound to mighty-press/post. MightyPress adds filters in query.mightyPress; core keeps post type, taxonomy, author, sticky (featured), order, per page and pagination.",
			settings: {
				meta: '[ { "key": "public_meta_key", "compare": "= | != | > | >= | < | <= | LIKE | NOT LIKE | EXISTS | NOT EXISTS", "value": "…", "type": "CHAR | NUMERIC | DATE | DATETIME" } ] (up to 5, all must match; keys starting with _ are ignored)',
				orderByMeta:
					'{ "key": "meta_key", "type": "CHAR | NUMERIC | DATE | DATETIME" } (direction from query.order; posts without the field are kept)',
				match: '"all" (default) or "any": how meta conditions combine',
				featured:
					'true: only posts whose Featured toggle (meta mighty_press_featured) is on; for posts, use core sticky instead',
				after: 'published on or after: YYYY-MM-DD, today, tomorrow, yesterday, now, +N days|weeks|months|years, -N …',
				before: 'published on or before (same formats)',
			},
			example: {
				blockName: 'core/query',
				attrs: {
					query: {
						perPage: 3,
						postType: 'event',
						order: 'asc',
						orderBy: 'date',
						inherit: false,
						mightyPress: {
							meta: [
								{
									key: 'event_date',
									compare: '>=',
									value: 'today',
									type: 'DATE',
								},
							],
							orderByMeta: { key: 'event_date', type: 'DATE' },
						},
					},
				},
				innerBlocks: [
					{
						blockName: 'core/post-template',
						innerBlocks: [
							{
								blockName: 'mighty-press/heading',
								attrs: {
									uniqueId: 'e1v2n3t4',
									content: 'Event title',
									level: 3,
									metadata: {
										bindings: {
											content: {
												source: 'mighty-press/post',
												args: { field: 'title' },
											},
										},
									},
								},
							},
						],
					},
				],
			},
		},
		colorSchemes: {
			description:
				'Dark mode and colored bands. tokens.schemes.{key} is a partial color/gradient tree applied over the normal tokens. Every scheme re-declares all color and gradient variables, so gradients and derived (color-mix) colors follow too.',
			darkMode: {
				source: 'tokens.schemes.dark',
				settings: {
					system: "follow the visitor's system setting (default)",
					light: 'light unless the visitor switches',
					dark: 'dark unless the visitor switches',
					off: 'always light; schemes.dark is still usable on sections',
				},
				mechanism:
					'A tiny inline script in <head> sets <html data-mighty-press-scheme="light|dark"> before first paint from the visitor\'s saved choice (localStorage) or the setting; without JavaScript the system setting applies through a media query. Toggles call window.mightyPressScheme.set("dark" | "light" | null) or .toggle(); a mighty-press-scheme event fires on document.',
				requires:
					'settings.globalStyles (or theme CSS using the tokens) so the page background and text follow the tokens.',
			},
			blockAttribute:
				'Section and Column have scheme: inverse | light | dark | another schemes key. Classes: has-scheme mighty-press-scheme-{key}. The block gets the scheme background and text color by default (instance colors still win); headings use color.heading and links color.primary inside it.',
			classes: {
				'.mighty-press-scheme-{key}': 'that scheme',
				'.mighty-press-scheme-light': 'the normal (light) tokens',
				'.mighty-press-scheme-inverse':
					'dark on a light page, light on a dark page',
			},
		},

		sectionBackground: {
			layers: [
				'colors.background (background-color)',
				'background.image',
				'background.gradient (over the image, always 100% 100%)',
				'background.overlayColor at overlayOpacity (::before)',
				'background.texture (::after)',
				'content',
			],
			textures: TEXTURES,
			recipes: {
				'photo hero with readable text': {
					minHeight: { desktop: { custom: '80vh' } },
					verticalAlign: 'center',
					colors: { text: { token: 'color.white' } },
					background: {
						image: { id: 0, url: '/path/to/photo.jpg' },
						gradient: { token: 'gradient.shade' },
					},
				},
				'parallax-style fixed photo band': {
					background: {
						image: { id: 0, url: '/path/to/photo.jpg' },
						fixed: true,
					},
					minHeight: { desktop: { custom: '60vh' } },
				},
				'brand gradient call to action': {
					colors: { text: { token: 'color.white' } },
					background: {
						gradient: { token: 'gradient.brand' },
						texture: 'dots',
						textureOpacity: 0.12,
					},
				},
				'subtle textured band': {
					colors: { background: { token: 'color.surface' } },
					background: { texture: 'grain', textureOpacity: 0.08 },
				},
			},
		},

		textFormats: {
			description:
				'Inline styling inside heading and text content, made by the text selection toolbar. Write the same markup when converting styled words.',
			color: '<span class="mighty-press-color" data-color="{key}" style="color: var(--mighty-press-color-{key});">words</span>',
			colorCustom:
				'<span class="mighty-press-color" style="color: #hex;">words</span>',
			size: '<span class="mighty-press-size" data-size="{key}" style="font-size: var(--mighty-press-size-text-{key});">words</span>',
			sizeCustom:
				'<span class="mighty-press-size" style="font-size: 6rem;">words</span>',
			native: [
				'<strong>',
				'<em>',
				'<u> via <span style="text-decoration: underline;">',
				'<s>',
				'<a href>',
			],
		},

		mappingHints: [
			{
				from: 'site-specific features with their own data or behavior (schedules, now playing, stream players, custom feeds)',
				to: 'a companion add-on plugin built on the extension API (see extensionApi), not MightyPress settings',
			},
			{
				from: 'WP_Query loops in templates (upcoming events, latest posts, featured posts, sorted by a custom field)',
				to: 'core/query with query.mightyPress filters and MightyPress blocks bound to mighty-press/post (see queryLoop)',
			},
			{
				from: 'template PHP that prints site or post data (bloginfo, the_title, the_permalink, get_post_meta, date("Y"))',
				to: 'a Heading, Text or Button with metadata.bindings (see bindings)',
			},
			{
				from: 'theme style variations / style picker (styles/*.json)',
				to: 'presets in the theme file',
			},
			{
				from: 'dark palette, prefers-color-scheme or a dark mode toggle',
				to: 'tokens.schemes.dark + settings.darkMode; the toggle calls window.mightyPressScheme.toggle()',
			},
			{
				from: 'dark or colored bands (.on-dark, inverse backgrounds, footers)',
				to: 'section or column scheme: inverse, dark or a named scheme',
			},
			{
				from: 'color-mix() tints, soft accents, translucent borders',
				to: 'color tokens whose value is color-mix(in srgb, var(--mighty-press-color-x) N%, transparent)',
			},
			{
				from: '@font-face rules or theme.json fontFace',
				to: 'fonts in the theme file',
			},
			{
				from: 'theme.json settings.color.palette',
				to: 'tokens color.* by role (primary, secondary, accent, heading, text, background, surface, border…); extra brand colors as new keys',
			},
			{
				from: 'darker/lighter shade used on hover',
				to: 'color.{key}-hover',
			},
			{
				from: 'theme.json settings.color.gradients',
				to: 'gradient.* (rewrite hex stops as var(--mighty-press-color-*) when they match a color token)',
			},
			{
				from: 'theme.json typography.fontFamilies',
				to: 'font.heading, font.body, font.mono (family stack only; keep fontFace in the theme)',
			},
			{
				from: 'theme.json typography.fontSizes',
				to: 'size.text.* by nearest step; fluid {min,max} -> {min,max} in rem',
			},
			{
				from: 'theme.json spacing.spacingSizes / spacingScale',
				to: 'space.* by nearest value; only override the scale if the theme rhythm differs',
			},
			{
				from: 'theme.json shadow.presets',
				to: 'shadow.sm/md/lg (+ new keys)',
			},
			{
				from: 'theme.json settings.layout contentSize / wideSize',
				to: 'nothing: width.content and width.wide already follow them',
			},
			{
				from: 'styles.elements.h1-h6, styles.typography',
				to: 'textStyles h1-h6 and body',
			},
			{
				from: 'styles.elements.button',
				to: 'textStyles.button + color.primary / primary-hover; radius.md (button default radius)',
			},
			{
				from: 'core/cover',
				to: 'mighty-press/section with background.image, overlayColor, minHeight',
			},
			{
				from: 'core/group (full width, colored)',
				to: 'mighty-press/section',
			},
			{
				from: 'core/group (card, box)',
				to: 'mighty-press/column inside a row, or a section with innerWidth',
			},
			{
				from: 'core/columns + core/column',
				to: 'mighty-press/row (columns, layout per device) + mighty-press/column',
			},
			{
				from: 'core/heading',
				to: 'mighty-press/heading (level = semantics, typography.preset = look)',
			},
			{ from: 'core/paragraph', to: 'mighty-press/text' },
			{
				from: 'core/buttons + core/button',
				to: 'mighty-press/buttons + mighty-press/button (variant fill/outline/text)',
			},
			{
				from: 'core/spacer',
				to: 'mighty-press/spacer (height in space tokens)',
			},
			{
				from: 'is-style-* block styles (block-styles.php, register_block_style)',
				to: 'blockStyles in the theme file + blockStyle on each block; a textStyles preset for recurring text looks',
			},
			{
				from: 'background-attachment: fixed / parallax',
				to: 'section background.fixed',
			},
			{
				from: 'decorative pattern backgrounds',
				to: 'section background.texture (+ textureColor, textureOpacity, textureScale)',
			},
			{
				from: 'small uppercase label above a heading',
				to: 'mighty-press/text with typography.preset "eyebrow"',
			},
			{
				from: 'oversized hero words',
				to: 'heading with preset display / display-lg / display-xl, or a size text format on just those words',
			},
		],

		unsupported: [
			{
				feature: 'Images, galleries, video, embeds',
				workaround:
					'core blocks inside a section or column (an Image block is planned, roadmap Phase 4)',
			},
			{
				feature: 'Icons, icon lists, cards, testimonials',
				workaround:
					'column (card look) + heading/text; core/list for lists',
			},
			{
				feature: 'Accordions, tabs, sliders',
				workaround:
					'core/details for accordions; otherwise keep the theme or a plugin block',
			},
			{
				feature: 'Header, navigation, footer, templates',
				workaround:
					'keep in the theme (template parts); sections can be used inside them',
			},
			{
				feature: 'Hover effects beyond button colors, animations',
				workaround:
					'customCss on the block (needs unfiltered_html) or theme CSS targeting .mighty-press-* classes',
			},
			{
				feature: 'Per-block background on rows',
				workaround:
					'wrap the row in a section; row supports text and background color only',
			},
		],

		serialization: {
			rules: [
				'Block comment: <!-- wp:mighty-press/{name} {JSON attributes} --> … <!-- /wp:mighty-press/{name} --> for containers (section, row, column, buttons), <!-- wp:mighty-press/{name} {JSON attributes} /--> for the rest. All blocks are rendered by PHP; never write their HTML.',
				'Every block needs a uniqueId (^[a-z0-9-]{4,32}$, unique in the post). Without it the front end gets no instance CSS until the post is re-saved in the editor.',
				'Encode attribute JSON like serialize_block(): escape <, >, &, ", and "--" inside strings as \\u003c, \\u003e, \\u0026, \\u0022, \\u002d\\u002d. Prefer calling serialize_blocks() in PHP or wp.blocks.serialize() in JS.',
				'Omit attributes that equal the default; empty values produce no CSS.',
				'row children must all be mighty-press/column; buttons children must all be mighty-press/button.',
				'customCss is stripped when the saving user lacks unfiltered_html.',
				'When inserting with wp_insert_post, wrap content in wp_slash().',
			],
			example:
				'<!-- wp:mighty-press/section {"uniqueId":"a1b2c3d4","minHeight":{"desktop":{"custom":"70vh"}},"verticalAlign":"center","colors":{"text":{"token":"color.white"},"background":{"token":"color.heading"}},"background":{"gradient":{"token":"gradient.glow"},"texture":"dots","textureOpacity":0.1}} -->\n<!-- wp:mighty-press/text {"uniqueId":"e5f60718","content":"New season","typography":{"preset":"eyebrow"},"colors":{"text":{"token":"color.accent"}}} /-->\n\n<!-- wp:mighty-press/heading {"uniqueId":"9a8b7c6d","content":"Made \\u003cspan class=\\u0022mighty-press-size\\u0022 data-size=\\u00229xl\\u0022 style=\\u0022font-size: var(\\u002d\\u002dmighty-press-size-text-9xl);\\u0022\\u003ebig\\u003c/span\\u003e","level":1,"typography":{"preset":"display"}} /-->\n\n<!-- wp:mighty-press/row {"uniqueId":"0f1e2d3c","columns":3,"layout":{"desktop":"equal","tablet":"two","mobile":"stack"}} -->\n<!-- wp:mighty-press/column {"uniqueId":"4b5a6978","spacing":{"padding":{"desktop":{"top":{"token":"space.6"},"right":{"token":"space.6"},"bottom":{"token":"space.6"},"left":{"token":"space.6"},"linked":true}}},"colors":{"background":{"token":"color.surface"},"text":{"token":"color.text"}},"border":{"radius":{"desktop":{"top":{"token":"radius.lg"},"right":{"token":"radius.lg"},"bottom":{"token":"radius.lg"},"left":{"token":"radius.lg"}}}}} -->\n<!-- wp:mighty-press/heading {"uniqueId":"8796a5b4","content":"Fast","level":3} /-->\n<!-- /wp:mighty-press/column -->\n<!-- /wp:mighty-press/row -->\n\n<!-- wp:mighty-press/buttons {"uniqueId":"c3d2e1f0","justify":{"desktop":"center"}} -->\n<!-- wp:mighty-press/button {"uniqueId":"1a2b3c4e","text":"Get started","url":"/start"} /-->\n\n<!-- wp:mighty-press/button {"uniqueId":"5f6e7d8c","text":"Learn more","url":"/about","variant":"outline","colors":{"text":{"token":"color.white"},"border":{"token":"color.white"}}} /-->\n<!-- /wp:mighty-press/buttons -->\n<!-- /wp:mighty-press/section -->',
		},

		cssRules: {
			description:
				'Only for CSS the theme keeps or adds around MightyPress output. Never style bare elements globally.',
			specificity: [
				{
					level: 'theme and global styles',
					selector: 'h1, :root :where(h1)',
					specificity: '(0,1,0) or lower',
				},
				{
					level: 'MightyPress components and text styles',
					selector: ':root .mighty-press-x',
					specificity: '(0,2,0)',
				},
				{
					level: 'MightyPress instance CSS',
					selector: ':root .mighty-press-x.mighty-press-block-{id}',
					specificity: '(0,3,0)',
				},
				{
					level: 'visibility utilities',
					selector: '.mighty-press-u-hide-*',
					specificity: '!important',
				},
			],
			advice: [
				'To restyle every instance of a component from the theme, change tokens first; otherwise use (0,2,0) selectors after the plugin CSS.',
				"Don't use !important or cascade layers; unlayered theme CSS beats layered CSS.",
			],
		},

		verification: [
			'Every block validates against blocks[NAME].attributesSchema and has a unique uniqueId.',
			'The override file validates against definitions.tokenOverrides and imports without dropping keys (compare Settings > MightyPress after import).',
			'No hard-coded hex or px value where a token with the same value exists.',
			'Pages open in the block editor without "This block contains unexpected or invalid content".',
			'Front end at 1280px, 900px and 375px matches the old theme within the documented gaps.',
			'Heading levels stay in order (one h1 per page); text contrast is at least WCAG AA.',
		],

		definitions: {
			tokenRef: {
				type: 'string',
				pattern: '^[a-z0-9]+(?:[.-][a-z0-9]+)*$',
			},
			customValue: {
				type: [ 'string', 'number' ],
				maxLength: CUSTOM_MAX,
				not: {
					type: 'string',
					pattern:
						'[;{}<>\\\\]|/\\*|[uU][rR][lL]\\s*\\(|[eE][xX][pP][rR][eE][sS][sS][iI][oO][nN]\\s*\\(',
				},
			},
			tokenOrCustom: {
				oneOf: [
					{
						type: 'object',
						required: [ 'token' ],
						additionalProperties: false,
						properties: {
							token: { $ref: '#/definitions/tokenRef' },
							alpha: { type: 'integer', minimum: 0, maximum: 99 },
						},
					},
					{
						type: 'object',
						required: [ 'custom' ],
						additionalProperties: false,
						properties: {
							custom: { $ref: '#/definitions/customValue' },
						},
					},
				],
			},
			box: {
				type: 'object',
				additionalProperties: false,
				properties: {
					top: { $ref: '#/definitions/tokenOrCustom' },
					right: { $ref: '#/definitions/tokenOrCustom' },
					bottom: { $ref: '#/definitions/tokenOrCustom' },
					left: { $ref: '#/definitions/tokenOrCustom' },
					linked: { type: 'boolean' },
				},
			},
			tokenOrCustomPerDevice: responsiveSchema( {
				$ref: '#/definitions/tokenOrCustom',
			} ),
			boxPerDevice: responsiveSchema( { $ref: '#/definitions/box' } ),
			image: {
				type: 'object',
				required: [ 'url' ],
				additionalProperties: false,
				properties: {
					id: { type: 'integer', minimum: 0 },
					url: { type: 'string', minLength: 1 },
				},
			},
			tokenKey: { type: 'string', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$' },
			tokenValue: {
				type: [ 'string', 'number' ],
				maxLength: TOKEN_VALUE_MAX,
				not: {
					type: 'string',
					pattern:
						'[;{}<>\\\\]|/\\*|[eE][xX][pP][rR][eE][sS][sS][iI][oO][nN]\\s*\\(',
				},
			},
			tokenTree: {
				type: 'object',
				additionalProperties: false,
				properties: {
					...Object.fromEntries(
						Object.keys( categories )
							.filter( ( c ) => c !== 'size' )
							.map( ( c ) => [
								c,
								{
									type: 'object',
									propertyNames: {
										$ref: '#/definitions/tokenKey',
									},
									additionalProperties: {
										$ref: '#/definitions/tokenValue',
									},
								},
							] )
					),
					size: {
						type: 'object',
						additionalProperties: false,
						properties: {
							text: {
								type: 'object',
								propertyNames: {
									$ref: '#/definitions/tokenKey',
								},
								additionalProperties: {
									type: 'object',
									required: [ 'min', 'max' ],
									additionalProperties: false,
									properties: {
										min: {
											type: 'number',
											exclusiveMinimum: 0,
										},
										max: {
											type: 'number',
											exclusiveMinimum: 0,
										},
									},
								},
							},
						},
					},
					schemes: {
						type: 'object',
						description:
							'Color schemes: schemes.dark is the dark mode and the inverse scheme; other keys are named schemes for sections and columns. Each is a partial tree of color (and gradient) tokens.',
						propertyNames: { $ref: '#/definitions/tokenKey' },
						additionalProperties: {
							type: 'object',
							properties: {
								label: { type: 'string' },
								'color-scheme': { enum: [ 'light', 'dark' ] },
							},
							additionalProperties: {
								type: 'object',
								propertyNames: {
									$ref: '#/definitions/tokenKey',
								},
								additionalProperties: {
									$ref: '#/definitions/tokenValue',
								},
							},
						},
					},
					textStyles: {
						type: 'object',
						propertyNames: {
							$ref: '#/definitions/tokenKey',
						},
						additionalProperties: {
							type: 'object',
							additionalProperties: false,
							properties: {
								label: { type: 'string' },
								family: { type: 'string' },
								size: { type: 'string' },
								weight: { type: 'string' },
								lineHeight: { type: 'string' },
								letterSpacing: { type: 'string' },
								transform: { type: 'string' },
							},
						},
					},
				},
			},
			tokenOverrides: {
				type: 'object',
				required: [ 'overrides' ],
				properties: {
					plugin: { const: 'mighty-press' },
					version: { type: 'string' },
					overrides: { $ref: '#/definitions/tokenTree' },
					preset: { type: 'string' },
					presets: { $ref: '#/definitions/presets' },
					settings: { $ref: '#/definitions/settings' },
				},
			},
			presets: {
				type: 'object',
				propertyNames: { $ref: '#/definitions/tokenKey' },
				additionalProperties: {
					type: 'object',
					required: [ 'tokens' ],
					additionalProperties: false,
					properties: {
						label: { type: 'string' },
						tokens: { $ref: '#/definitions/tokenTree' },
					},
				},
			},
			settings: {
				type: 'object',
				additionalProperties: false,
				properties: {
					darkMode: { enum: DARK_MODES },
					globalStyles: { type: 'boolean' },
					animations: { type: 'boolean' },
				},
			},
			fontFace: {
				type: 'object',
				required: [ 'family', 'src' ],
				additionalProperties: false,
				properties: {
					family: {
						type: 'string',
						pattern: '^[A-Za-z0-9][A-Za-z0-9 _-]{0,63}$',
					},
					src: {
						type: 'string',
						pattern: '\\.(woff2|woff|ttf|otf)$',
					},
					weight: {
						type: 'string',
						pattern: '^[1-9]00(?: [1-9]00)?$',
					},
					style: { enum: [ 'normal', 'italic' ] },
					unicodeRange: {
						type: 'string',
						pattern:
							'^U\\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?(?:, ?U\\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?)*$',
					},
				},
			},
			themeFile: {
				type: 'object',
				additionalProperties: false,
				properties: {
					$schema: { type: 'string' },
					tokens: { $ref: '#/definitions/tokenTree' },
					presets: { $ref: '#/definitions/presets' },
					settings: { $ref: '#/definitions/settings' },
					fonts: {
						type: 'array',
						items: { $ref: '#/definitions/fontFace' },
					},
					blockStyles: {
						type: 'object',
						description:
							"Saved block styles: block name => style key => { label, attributes }. attributes use the block's attribute shapes, without identity, content or customCss.",
						propertyNames: { pattern: '^mighty-press/[a-z0-9-]+$' },
						additionalProperties: {
							type: 'object',
							propertyNames: { $ref: '#/definitions/tokenKey' },
							additionalProperties: {
								type: 'object',
								required: [ 'attributes' ],
								additionalProperties: false,
								properties: {
									label: { type: 'string' },
									attributes: { type: 'object' },
								},
							},
						},
					},
				},
			},
		},
	};
}

const serialize = ( guide ) => JSON.stringify( guide, null, '\t' ) + '\n';

/**
 * Standalone JSON Schema files (draft-07) for editors and CI: the theme file
 * and the settings export/import file. Built from the guide's definitions.
 *
 * @param {Object} guide Built guide.
 * @return {Object<string, Object>} Relative path => schema.
 */
const SCHEMAS = {
	'schema/theme.schema.json': {
		root: 'themeFile',
		title: 'MightyPress theme file (mighty-press.json)',
	},
	'schema/overrides.schema.json': {
		root: 'tokenOverrides',
		title: 'MightyPress settings export (token overrides)',
	},
};
const schemas = ( guide ) =>
	Object.fromEntries(
		Object.entries( SCHEMAS ).map( ( [ file, { root, title } ] ) => [
			file,
			{
				$schema: 'http://json-schema.org/draft-07/schema#',
				title,
				$comment: `Generated by scripts/design-guide.cjs from docs/design-guide.json definitions (API ${ API_VERSION }). Do not edit.`,
				$ref: `#/definitions/${ root }`,
				definitions: guide.definitions,
			},
		] )
	);

module.exports = {
	build,
	serialize,
	schemas,
	OUT,
	FLUID,
	CUSTOM_MAX,
	TOKEN_VALUE_MAX,
	MEDIA,
	TEXTURES,
	DARK_MODES,
	BINDABLE,
	POST_FIELDS,
	API_VERSION,
	COMMON_ATTRIBUTES,
};

if ( require.main === module ) {
	const guide = build();
	fs.writeFileSync( OUT, serialize( guide ) );
	process.stdout.write( `Wrote ${ path.relative( ROOT, OUT ) }\n` );
	for ( const [ file, schema ] of Object.entries( schemas( guide ) ) ) {
		fs.writeFileSync( path.join( ROOT, file ), serialize( schema ) );
		process.stdout.write( `Wrote ${ file }\n` );
	}
}
