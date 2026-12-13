/**
 * Instance CSS generator (editor side).
 *
 * Twin of includes/Css/Generator.php. Both must produce byte-identical output
 * for the fixtures in tests/fixtures/css. Change them together.
 */

export const MEDIA = {
	desktop: '',
	tablet: '@media (max-width:1024px)',
	mobile: '@media (max-width:767px)',
};

const DEVICES = Object.keys( MEDIA );
const SIDES = [ 'top', 'right', 'bottom', 'left' ];
const CORNERS = {
	top: 'top-left',
	right: 'top-right',
	bottom: 'bottom-right',
	left: 'bottom-left',
};

const isPlainObject = ( value ) =>
	value !== null && typeof value === 'object' && ! Array.isArray( value );

const isNumber = ( value ) =>
	typeof value === 'number' && Number.isFinite( value );

export function selector( base, id ) {
	return ':root .' + base + '.mighty-press-block-' + id;
}

export function validId( id ) {
	return typeof id === 'string' && /^[a-z0-9-]{4,32}$/.test( id );
}

export function generate( map, attributes, id, customCss = '' ) {
	if ( ! validId( id ) || ! map?.base ) {
		return '';
	}

	const root = selector( map.base, id );
	const buckets = {
		desktop: new Map(),
		tablet: new Map(),
		mobile: new Map(),
	};

	for ( const rule of map.rules || [] ) {
		const value = getPath( attributes, rule.attr );
		if ( value === null || value === undefined ) {
			continue;
		}
		const sel = root + ( rule.selector || '' );
		for ( const [ device, deviceValue ] of byDevice( value ) ) {
			const decls = declarations( rule, deviceValue );
			if ( ! decls.length ) {
				continue;
			}
			if ( ! buckets[ device ].has( sel ) ) {
				buckets[ device ].set( sel, [] );
			}
			buckets[ device ].get( sel ).push( ...decls );
		}
	}

	let css = '';
	for ( const device of DEVICES ) {
		let block = '';
		for ( const [ sel, decls ] of buckets[ device ] ) {
			block += sel + '{' + decls.join( '' ) + '}';
		}
		if ( block === '' ) {
			continue;
		}
		css +=
			MEDIA[ device ] === ''
				? block
				: MEDIA[ device ] + '{' + block + '}';
	}

	return css + scopeCustomCss( customCss || '', root );
}

export function resolve( value ) {
	if ( ! isPlainObject( value ) ) {
		return null;
	}
	if ( typeof value.token === 'string' ) {
		if ( ! /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test( value.token ) ) {
			return null;
		}
		const variable =
			'var(--mighty-press-' + value.token.replaceAll( '.', '-' ) + ')';
		const { alpha } = value;
		// Derived color (standard 5.1): the token at alpha% opacity.
		if ( Number.isInteger( alpha ) && alpha >= 0 && alpha < 100 ) {
			return `color-mix(in srgb, ${ variable } ${ alpha }%, transparent)`;
		}
		return variable;
	}
	if ( value.custom !== undefined && value.custom !== null ) {
		return sanitizeValue( value.custom );
	}
	return null;
}

export function sanitizeValue( value ) {
	if ( isNumber( value ) ) {
		value = String( value );
	}
	if ( typeof value !== 'string' ) {
		return null;
	}
	value = value.trim();
	if ( value === '' || value.length > 400 ) {
		return null;
	}
	if ( /[;{}<>\\]|\/\*|url\s*\(|expression\s*\(/i.test( value ) ) {
		return null;
	}
	return value;
}

export function scopeCustomCss( css, root ) {
	return css
		.replaceAll( '<', '' )
		.replace( /@import/gi, '' )
		.replace( /\bselector\b/g, root )
		.trim();
}

function byDevice( value ) {
	if ( ! isResponsive( value ) ) {
		return [ [ 'desktop', value ] ];
	}
	return DEVICES.filter(
		( device ) => value[ device ] !== null && value[ device ] !== undefined
	).map( ( device ) => [ device, value[ device ] ] );
}

export function isResponsive( value ) {
	if ( ! isPlainObject( value ) ) {
		return false;
	}
	const keys = Object.keys( value );
	return keys.length > 0 && keys.every( ( key ) => DEVICES.includes( key ) );
}

function declarations( rule, value ) {
	const type = rule.type || 'value';
	const property = rule.property;

	switch ( type ) {
		case 'box':
		case 'corners': {
			if ( ! isPlainObject( value ) ) {
				return [];
			}
			const out = [];
			for ( const side of SIDES ) {
				const css = resolve( value[ side ] );
				if ( css === null ) {
					continue;
				}
				const name = type === 'corners' ? CORNERS[ side ] : side;
				out.push(
					property.replace( '{side}', name ) + ':' + css + ';'
				);
			}
			return out;
		}

		case 'raw': {
			const css = raw( rule, value );
			return css === null ? [] : [ property + ':' + css + ';' ];
		}

		case 'image': {
			const url = isPlainObject( value ) ? value.url : null;
			if (
				typeof url !== 'string' ||
				! /^(https?:\/\/|\/)[^"'\\()\s<>]+$/.test( url )
			) {
				return [];
			}
			return [ property + ':url("' + url + '");' ];
		}

		default: {
			const css = resolve( value );
			return css === null ? [] : [ property + ':' + css + ';' ];
		}
	}
}

function raw( rule, value ) {
	if ( typeof value !== 'string' && ! isNumber( value ) ) {
		return null;
	}
	if ( rule.values ) {
		const key = String( value );
		return Object.hasOwn( rule.values, key ) ? rule.values[ key ] : null;
	}
	if ( rule.enum ) {
		return rule.enum.includes( value ) ? String( value ) : null;
	}
	if ( ! isNumber( value ) ) {
		return null;
	}
	if (
		( rule.min !== undefined && value < rule.min ) ||
		( rule.max !== undefined && value > rule.max )
	) {
		return null;
	}
	return String( value ) + ( rule.unit || '' );
}

function getPath( data, path ) {
	let current = data;
	for ( const key of path.split( '.' ) ) {
		if ( ! isPlainObject( current ) || ! Object.hasOwn( current, key ) ) {
			return null;
		}
		current = current[ key ];
	}
	return current;
}
