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
	'background.texture': 'Pattern drawn over the overlay (::after).',
	'background.textureColor': 'Texture color (default: the text color).',
	'background.textureOpacity': 'Texture opacity 0-1 (default 0.15).',
	'background.textureScale': 'Texture tile size in px (default 24).',
	'visibility.hideOnDesktop': 'Hide above 1024px.',
	'visibility.hideOnTablet': 'Hide from 768px to 1024px.',
	'visibility.hideOnMobile': 'Hide below 768px.',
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
			values: TEXTURES,
			description: describe( name, 'background.texture' ),
			css: { class: 'has-texture has-texture-{value}' },
		};
		extra[ 'background.fixed' ] = {
			shape: 'boolean',
			description: describe( name, 'background.fixed' ),
			css: { class: 'has-fixed-background' },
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
	if ( key === 'level' ) {
		out.values = [ 1, 2, 3, 4, 5, 6 ];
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
	if ( key === 'uniqueId' ) {
		return { type: 'string', pattern: '^[a-z0-9-]{4,32}$' };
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
				do: "For each category in tokens.categories, assign theme values to the existing keys by role (see each token's role). Reuse existing keys before adding new ones; add a key only for a value with a distinct role. Use mappingHints. Keep white and black. Values equal to the base need not be overridden.",
				output: 'deliverables.tokenOverrides',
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
				do: 'Fonts are loaded by the theme (font tokens only name them). Header, navigation, footer and templates stay in the theme (block theme template parts). Content types MightyPress has no block for use core blocks inside sections and columns (see unsupported).',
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
			tokenOverrides: {
				description:
					'One JSON file with only the token keys that differ from base. Import it from Settings > MightyPress > Import a JSON export (replaces all current overrides), or paste the overrides object into the JSON editor on that page.',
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
					{ custom: '#1a2b3c' },
					{ custom: 'clamp(2rem, 5vw, 4rem)' },
				],
				rules: [
					'A token is written as var(--mighty-press-{path with dots as dashes}). The path is only shape-checked, so a typo produces an undefined variable.',
					`A custom value is at most ${ CUSTOM_MAX } characters, without ; { } < > \\ /* url( or expression(; otherwise it is dropped.`,
					'Numbers are accepted as custom values.',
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
				from: 'is-style-* block styles',
				to: 'attributes on the block, or a textStyles preset for recurring text looks',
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
			tokenOverrides: {
				type: 'object',
				required: [ 'overrides' ],
				properties: {
					plugin: { const: 'mighty-press' },
					version: { type: 'string' },
					overrides: {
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
				},
			},
		},
	};
}

const serialize = ( guide ) => JSON.stringify( guide, null, '\t' ) + '\n';

module.exports = {
	build,
	serialize,
	OUT,
	FLUID,
	CUSTOM_MAX,
	TOKEN_VALUE_MAX,
	MEDIA,
	TEXTURES,
};

if ( require.main === module ) {
	fs.writeFileSync( OUT, serialize( build() ) );
	process.stdout.write( `Wrote ${ path.relative( ROOT, OUT ) }\n` );
}
