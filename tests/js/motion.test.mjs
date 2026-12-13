import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	HOVER_EFFECTS,
	ENTRANCES,
	BACKGROUND_TEXTURES,
	EFFECT_LAYERS,
} from '../../src/utils/wrapper.js';

const php = readFileSync(
	new URL( '../../includes/Blocks/Render.php', import.meta.url ),
	'utf8'
);
const list = ( name ) =>
	[
		...php
			.match( new RegExp( `${ name } = array\\(([^)]*)\\)` ) )[ 1 ]
			.matchAll( /'([^']+)'/g ),
	].map( ( m ) => m[ 1 ] );

test( 'hover effects, entrances and textures match PHP', () => {
	assert.deepEqual( list( 'HOVER_EFFECTS' ), HOVER_EFFECTS );
	assert.deepEqual( list( 'ENTRANCES' ), ENTRANCES );
	assert.deepEqual( list( 'BACKGROUND_TEXTURES' ), BACKGROUND_TEXTURES );
	assert.deepEqual( list( 'EFFECT_LAYERS' ), EFFECT_LAYERS );
} );

test( 'divider shapes are safe path data', () => {
	const data = JSON.parse(
		readFileSync(
			new URL( '../../schema/dividers.json', import.meta.url ),
			'utf8'
		)
	);
	assert.equal( data.viewBox, '0 0 1200 120' );
	for ( const [ key, d ] of Object.entries( data.shapes ) ) {
		assert.match( key, /^[a-z]+$/ );
		assert.match( d, /^M[0-9MLHVCSQTAZmlhvcsqtaz .,-]+$/ );
	}
} );
