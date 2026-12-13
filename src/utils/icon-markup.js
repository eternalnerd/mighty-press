/**
 * Icon SVG markup from an icon definition (standard 6.13). Twin: Blocks\Icons::svg().
 * Kept free of the JSON import so Node tests can load it.
 */

const escape = ( value ) =>
	String( value )
		.replace( /&/g, '&amp;' )
		.replace( /"/g, '&quot;' )
		.replace( /'/g, '&#039;' )
		.replace( /</g, '&lt;' )
		.replace( />/g, '&gt;' );

/**
 * SVG root attributes, in output order.
 *
 * @param {Object|undefined} icon  { viewBox, fill, stroke?, strokeWidth?, body }.
 * @param {string}           label Accessible name ('' = decorative).
 * @return {Array|null} [ [ name, value ], … ], or null without an icon.
 */
export function svgAttributes( icon, label = '' ) {
	if ( ! icon ) {
		return null;
	}
	const attributes = [
		[ 'class', 'mighty-press-icon' ],
		[ 'xmlns', 'http://www.w3.org/2000/svg' ],
		[ 'viewBox', icon.viewBox ],
		[ 'fill', icon.fill ],
	];
	if ( icon.stroke ) {
		attributes.push(
			[ 'stroke', icon.stroke ],
			[ 'stroke-width', icon.strokeWidth ]
		);
	}
	attributes.push( [ 'width', '1em' ], [ 'height', '1em' ] );
	if ( label ) {
		attributes.push( [ 'role', 'img' ], [ 'aria-label', label ] );
	} else {
		attributes.push( [ 'aria-hidden', 'true' ] );
	}
	attributes.push( [ 'focusable', 'false' ] );
	return attributes;
}

/**
 * Inline SVG markup.
 *
 * @param {Object|undefined} icon  Icon definition.
 * @param {string}           label Accessible name.
 * @return {string} Markup, or '' without an icon.
 */
export function svgMarkup( icon, label = '' ) {
	const attributes = svgAttributes( icon, label );
	if ( ! attributes ) {
		return '';
	}
	return (
		'<svg' +
		attributes
			.map( ( [ name, value ] ) => ` ${ name }="${ escape( value ) }"` )
			.join( '' ) +
		'>' +
		icon.body +
		'</svg>'
	);
}
