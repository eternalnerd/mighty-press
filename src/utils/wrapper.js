/**
 * Editor wrapper classes. Mirrors includes/Blocks/Render.php, except hidden
 * devices get an editor marker instead of being hidden (so they stay editable).
 *
 * @param {Object}   map        Style map.
 * @param {Object}   attributes Block attributes.
 * @param {string}   device     Current preview device.
 * @param {string[]} extra      Extra classes.
 * @return {string} Class names.
 */
export function wrapperClasses( map, attributes, device, extra = [] ) {
	const classes = [ map.base ];
	if ( attributes.uniqueId ) {
		classes.push( `mighty-press-block-${ attributes.uniqueId }` );
	}
	classes.push( ...schemeClasses( attributes ) );
	const key = 'hideOn' + device.charAt( 0 ).toUpperCase() + device.slice( 1 );
	if ( attributes.visibility?.[ key ] ) {
		classes.push( 'is-mighty-press-hidden' );
	}
	return [ ...classes, ...extra ].filter( Boolean ).join( ' ' );
}

/**
 * Color scheme classes (standard 4.5). Mirrors Render::scheme_classes().
 *
 * @param {Object} attributes Block attributes.
 * @return {string[]} Class names.
 */
export function schemeClasses( attributes ) {
	const { scheme } = attributes;
	if (
		typeof scheme !== 'string' ||
		! /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test( scheme )
	) {
		return [];
	}
	return [ 'has-scheme', `mighty-press-scheme-${ scheme }` ];
}

export const textStyleClass = ( preset, fallback ) =>
	`mighty-press-text-${ preset || fallback }`;

/** Hover effects (standard 6.16). Twin of Render::HOVER_EFFECTS. */
export const HOVER_EFFECTS = [ 'lift', 'grow', 'glow', 'dim' ];

/** Entrance animations (standard 6.16). Twin of Render::ENTRANCES. */
export const ENTRANCES = [
	'fade',
	'fade-up',
	'fade-down',
	'fade-left',
	'fade-right',
	'zoom',
];

/** Section effect layers (standard 6.16). Twin of Render::EFFECT_LAYERS. */
export const EFFECT_LAYERS = [ 'glow', 'aurora', 'beams', 'particles' ];

/** Built-in background textures (standard 6.7). Twin of Render::BACKGROUND_TEXTURES. */
export const BACKGROUND_TEXTURES = [
	'dots',
	'grid',
	'lines',
	'crosshatch',
	'grain',
];

/**
 * State classes for the `background` attribute group: overlay, texture
 * (built-in or an uploaded image), fixed image or parallax. Mirrors Render::background_classes().
 *
 * @param {Object} attributes Block attributes.
 * @return {string[]} Class names.
 */
export function backgroundClasses( attributes ) {
	const background = attributes.background || {};
	const classes = [];
	if ( background.overlayColor ) {
		classes.push( 'has-overlay' );
	}
	if (
		BACKGROUND_TEXTURES.includes( background.texture ) ||
		( background.texture === 'custom' && background.textureImage?.url )
	) {
		classes.push( 'has-texture', `has-texture-${ background.texture }` );
	}
	if ( background.image?.url ) {
		if ( background.fixed ) {
			classes.push( 'has-fixed-background' );
		} else if ( background.parallax ) {
			classes.push( 'has-parallax' );
		}
	}
	return classes;
}

/** Allowed custom HTML attribute names (standard 6.10). Twin of Render::HTML_ATTRIBUTE_NAME. */
export const HTML_ATTRIBUTE_NAME =
	/^(?:data-[a-z0-9][a-z0-9_.-]{0,63}|aria-[a-z]{1,32}|role|title|lang|dir|tabindex)$/;

/**
 * Custom HTML attributes from the `htmlAttributes` list. Twin of
 * Render::html_attributes().
 *
 * @param {Array} list [ { name, value } ].
 * @return {Object} name => value.
 */
export function htmlAttributes( list ) {
	const out = {};
	for ( const item of Array.isArray( list ) ? list : [] ) {
		const name =
			typeof item?.name === 'string'
				? item.name.trim().toLowerCase()
				: '';
		const raw = item?.value;
		const value =
			typeof raw === 'string' || typeof raw === 'number'
				? String( raw )
				: '';
		if ( ! HTML_ATTRIBUTE_NAME.test( name ) || value.length > 500 ) {
			continue;
		}
		if (
			( name === 'tabindex' && ! [ '-1', '0' ].includes( value ) ) ||
			( name === 'dir' && ! [ 'ltr', 'rtl', 'auto' ].includes( value ) )
		) {
			continue;
		}
		out[ name ] = value;
	}
	return out;
}
