import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	mergeStyle,
	subtractStyle,
	styleAttributes,
	STYLE_EXCLUDE,
} from '../../src/utils/block-styles.js';

const cases = JSON.parse(
	readFileSync( new URL( '../fixtures/block-styles.json', import.meta.url ) )
);

for ( const c of cases.merge ) {
	test( `merge: ${ c.name }`, () => {
		assert.deepEqual( mergeStyle( c.style, c.own ), c.expected );
	} );
	test( `subtract undoes merge: ${ c.name }`, () => {
		// What the editor saves after showing the merged value unchanged.
		const merged = mergeStyle( c.style, c.own );
		const own = {};
		for ( const key of Object.keys( merged ) ) {
			const rest = subtractStyle( merged[ key ], c.style[ key ] );
			if ( rest !== undefined ) {
				own[ key ] = rest;
			}
		}
		// Re-merging gives the same result, and nothing equal to the style is kept.
		assert.deepEqual( mergeStyle( c.style, own ), c.expected );
		for ( const [ key, value ] of Object.entries( own ) ) {
			assert.notDeepEqual( value, c.style[ key ] );
		}
	} );
}

test( 'styleAttributes drops identity, content and empty values', () => {
	assert.deepEqual(
		styleAttributes( {
			uniqueId: 'x',
			content: 'Hi',
			blockStyle: 'card',
			customCss: 'selector{}',
			colors: { text: { token: 'color.text' } },
			verticalAlign: '',
		} ),
		{ colors: { text: { token: 'color.text' } } }
	);
} );

test( 'exclude list matches PHP', () => {
	const php = readFileSync(
		new URL( '../../includes/Blocks/Block_Styles.php', import.meta.url ),
		'utf8'
	);
	const list = php.match( /EXCLUDE = array\( ([^)]*) \)/ )[ 1 ];
	assert.deepEqual(
		list.split( ',' ).map( ( s ) => s.trim().replace( /'/g, '' ) ),
		STYLE_EXCLUDE
	);
} );
