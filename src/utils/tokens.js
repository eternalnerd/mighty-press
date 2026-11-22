/**
 * Read the resolved design tokens the server exposes as `window.mightyPress`.
 */

export const getTokens = () => window.mightyPress?.tokens || {};

export const canCustomCss = () => !! window.mightyPress?.canCustomCss;

function getAt( tree, path ) {
	return path
		.split( '.' )
		.reduce( ( node, key ) => ( node ? node[ key ] : undefined ), tree );
}

function display( value ) {
	if ( value && typeof value === 'object' && 'min' in value ) {
		return value.min === value.max
			? `${ value.min }rem`
			: `${ value.min }–${ value.max }rem`;
	}
	return String( value );
}

/**
 * Options for one token category, in scale order.
 *
 * @param {string} path Category path, e.g. "space" or "size.text".
 * @return {{token: string, key: string, value: string, raw: *}[]} Options.
 */
export function tokenOptions( path ) {
	const node = getAt( getTokens(), path ) || {};
	return Object.entries( node )
		.filter( ( [ key ] ) => ! key.startsWith( '$' ) )
		.map( ( [ key, raw ] ) => ( {
			token: `${ path }.${ key }`,
			key,
			value: display( raw ),
			raw,
		} ) );
}

/**
 * Text style presets as select options.
 *
 * @return {{value: string, label: string}[]} Options.
 */
export function textStyleOptions() {
	return Object.entries( getTokens().textStyles || {} ).map(
		( [ key, style ] ) => ( { value: key, label: style.label || key } )
	);
}

/**
 * Hex (or other literal) for a color token, for swatches.
 *
 * @param {string} token e.g. "color.primary".
 * @return {string|undefined} Color.
 */
export function tokenColor( token ) {
	return getAt( getTokens(), token );
}
