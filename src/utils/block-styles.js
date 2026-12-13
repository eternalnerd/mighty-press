/**
 * Saved block styles (standard 6.8). Twin of includes/Blocks/Block_Styles.php.
 */

/** Attributes a style never holds. Twin of Block_Styles::EXCLUDE. */
export const STYLE_EXCLUDE = [
	'uniqueId',
	'anchor',
	'htmlAttributes',
	'blockStyle',
	'customCss',
	'content',
	'text',
	'url',
	'opensInNewTab',
	'rel',
	'level',
	'tagName',
	'columns',
	'align',
	'className',
	'lock',
	'metadata',
];

// A mergeable object: not a list, not a token-or-custom design value.
const isGroup = ( value ) =>
	value !== null &&
	typeof value === 'object' &&
	! Array.isArray( value ) &&
	! ( 'token' in value ) &&
	! ( 'custom' in value );

/**
 * Style values under the block's own (own wins). Twin of Block_Styles::merge().
 *
 * @param {*} style Style value.
 * @param {*} own   Block's own value.
 * @return {*} Merged value.
 */
export function mergeStyle( style, own ) {
	if ( own === null || own === undefined ) {
		return style;
	}
	if ( ! isGroup( style ) || ! isGroup( own ) ) {
		return own;
	}
	const out = { ...style };
	for ( const key of Object.keys( style ) ) {
		out[ key ] = mergeStyle( style[ key ], own[ key ] );
	}
	for ( const key of Object.keys( own ) ) {
		if ( ! ( key in style ) ) {
			out[ key ] = own[ key ];
		}
	}
	return out;
}

const same = ( a, b ) => JSON.stringify( a ) === JSON.stringify( b );

/**
 * What a value adds on top of the style: leaves equal to the style's are
 * dropped, so the block keeps following the style for them.
 *
 * @param {*} value Merged value from the editor.
 * @param {*} style Style value.
 * @return {*} The block's own part, or undefined.
 */
export function subtractStyle( value, style ) {
	if ( value === undefined || style === undefined || style === null ) {
		return value;
	}
	if ( ! isGroup( value ) || ! isGroup( style ) ) {
		return same( value, style ) ? undefined : value;
	}
	const out = {};
	for ( const [ key, item ] of Object.entries( value ) ) {
		const rest = subtractStyle( item, style[ key ] );
		if ( rest !== undefined ) {
			out[ key ] = rest;
		}
	}
	return Object.keys( out ).length ? out : undefined;
}

/**
 * The styleable part of a block's attributes.
 *
 * @param {Object} attributes Attributes.
 * @return {Object} Without STYLE_EXCLUDE keys and empty values.
 */
export function styleAttributes( attributes ) {
	const out = {};
	for ( const [ key, value ] of Object.entries( attributes || {} ) ) {
		if (
			! STYLE_EXCLUDE.includes( key ) &&
			value !== undefined &&
			value !== null &&
			value !== ''
		) {
			out[ key ] = value;
		}
	}
	return out;
}
