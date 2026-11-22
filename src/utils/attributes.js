/**
 * Immutable helpers for nested object attributes. Empty values are removed so
 * only real settings are saved (design standard 3.2).
 */
import { isResponsive } from '../css/generator';

const DEVICES = [ 'desktop', 'tablet', 'mobile' ];

const isObject = ( v ) =>
	v !== null && typeof v === 'object' && ! Array.isArray( v );

export function clean( value ) {
	if ( value === null || value === undefined || value === '' ) {
		return undefined;
	}
	if ( ! isObject( value ) ) {
		return value;
	}
	const out = {};
	for ( const [ key, child ] of Object.entries( value ) ) {
		const cleaned = clean( child );
		if ( cleaned !== undefined ) {
			out[ key ] = cleaned;
		}
	}
	// `linked` alone carries no styling.
	const keys = Object.keys( out );
	if ( ! keys.length || ( keys.length === 1 && keys[ 0 ] === 'linked' ) ) {
		return undefined;
	}
	return out;
}

export function getPath( data, path ) {
	return path
		.split( '.' )
		.reduce(
			( node, key ) => ( isObject( node ) ? node[ key ] : undefined ),
			data
		);
}

export function setPath( data, path, value ) {
	const [ key, ...rest ] = path.split( '.' );
	const base = isObject( data ) ? data : {};
	return {
		...base,
		[ key ]: rest.length
			? setPath( base[ key ], rest.join( '.' ), value )
			: value,
	};
}

/**
 * Bind get/set by dotted path to a block's attributes.
 *
 * @param {Object}   attributes    Block attributes.
 * @param {Function} setAttributes Setter.
 * @return {{get: Function, set: Function}} Accessors.
 */
export function bindAttributes( attributes, setAttributes ) {
	return {
		get: ( path ) => getPath( attributes, path ),
		set: ( path, value ) => {
			const [ top, ...rest ] = path.split( '.' );
			const next = rest.length
				? setPath( attributes[ top ], rest.join( '.' ), value )
				: value;
			setAttributes( { [ top ]: clean( next ) } );
		},
	};
}

/* Responsive values ------------------------------------------------------- */

export function getDeviceValue( value, device ) {
	if ( isResponsive( value ) ) {
		return value[ device ];
	}
	return device === 'desktop' ? value : undefined;
}

export function setDeviceValue( value, device, next ) {
	let base = {};
	if ( isResponsive( value ) ) {
		base = { ...value };
	} else if ( value !== undefined && value !== null ) {
		base = { desktop: value };
	}
	base[ device ] = next;
	return clean( base );
}

/**
 * Value a device inherits from larger breakpoints when it has none of its own.
 *
 * @param {*}      value  Responsive value.
 * @param {string} device Device.
 * @return {*} Inherited value.
 */
export function inheritedValue( value, device ) {
	const index = DEVICES.indexOf( device );
	for ( let i = index - 1; i >= 0; i-- ) {
		const v = getDeviceValue( value, DEVICES[ i ] );
		if ( v !== undefined && v !== null ) {
			return v;
		}
	}
	return undefined;
}

export const hasValue = ( value ) => clean( value ) !== undefined;
