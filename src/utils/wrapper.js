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
	const key = 'hideOn' + device.charAt( 0 ).toUpperCase() + device.slice( 1 );
	if ( attributes.visibility?.[ key ] ) {
		classes.push( 'is-mighty-press-hidden' );
	}
	return [ ...classes, ...extra ].filter( Boolean ).join( ' ' );
}

export const textStyleClass = ( preset, fallback ) =>
	`mighty-press-text-${ preset || fallback }`;

/** Built-in background textures (standard 6.7). Twin of Render::BACKGROUND_TEXTURES. */
export const BACKGROUND_TEXTURES = [
	'dots',
	'grid',
	'lines',
	'crosshatch',
	'grain',
];

/**
 * State classes for the `background` attribute group: overlay, texture and
 * fixed image. Mirrors Render::background_classes().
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
	if ( BACKGROUND_TEXTURES.includes( background.texture ) ) {
		classes.push( 'has-texture', `has-texture-${ background.texture }` );
	}
	if ( background.fixed && background.image?.url ) {
		classes.push( 'has-fixed-background' );
	}
	return classes;
}
