/**
 * Read the resolved design tokens the server exposes as `window.mightyPress`.
 */
import { __, sprintf } from '@wordpress/i18n';

export const getTokens = () => window.mightyPress?.tokens || {};

export const canCustomCss = () => !! window.mightyPress?.canCustomCss;

/**
 * Whether the running WordPress is at least this version (e.g. "7.2"),
 * compared by numeric major.minor.patch parts.
 *
 * @param {string} min Minimum version.
 * @return {boolean} At least `min`.
 */
export function wpAtLeast( min ) {
	const parts = ( v ) =>
		String( v || '0' )
			.split( /[.-]/ )
			.slice( 0, 3 )
			.map( ( n ) => parseInt( n, 10 ) || 0 );
	const have = parts( window.mightyPress?.wpVersion );
	const want = parts( min );
	for ( let i = 0; i < 3; i++ ) {
		if ( ( have[ i ] || 0 ) !== ( want[ i ] || 0 ) ) {
			return ( have[ i ] || 0 ) > ( want[ i ] || 0 );
		}
	}
	return true;
}

function getAt( tree, path ) {
	return path
		.split( '.' )
		.reduce( ( node, key ) => ( node ? node[ key ] : undefined ), tree );
}

// Token values that follow the theme, e.g. its content width.
const THEME_VALUE = /^var\(--wp--[\w-]+,\s*(.+)\)$/;

function display( value ) {
	const theme = typeof value === 'string' && value.match( THEME_VALUE );
	if ( theme ) {
		/* translators: %s: fallback value used when the theme sets none. */
		return sprintf( __( 'theme (or %s)', 'mighty-press' ), theme[ 1 ] );
	}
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
 * Color schemes a block can switch to (standard 4.5), as select options. Empty
 * when the tokens define no schemes. With a dark scheme: Inverse (the opposite
 * of the page), Light and Dark; then every other scheme by its label.
 *
 * @return {{value: string, label: string}[]} Options.
 */
export function schemeOptions() {
	const schemes = getTokens().schemes || {};
	const options = [];
	if ( schemes.dark ) {
		options.push(
			{ value: 'inverse', label: __( 'Inverse', 'mighty-press' ) },
			{ value: 'light', label: __( 'Light', 'mighty-press' ) },
			{
				value: 'dark',
				label: schemes.dark.label || __( 'Dark', 'mighty-press' ),
			}
		);
	}
	for ( const [ key, scheme ] of Object.entries( schemes ) ) {
		if (
			! [ 'dark', 'light', 'inverse' ].includes( key ) &&
			scheme &&
			typeof scheme === 'object'
		) {
			options.push( { value: key, label: scheme.label || key } );
		}
	}
	return options;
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
