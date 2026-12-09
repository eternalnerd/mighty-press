import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { MEDIA } from '../../src/css/generator.js';

const require = createRequire( import.meta.url );
const guide = require( '../../scripts/design-guide.cjs' );
const src = ( file ) =>
	readFileSync( new URL( '../../' + file, import.meta.url ), 'utf8' );

test( 'docs/design-guide.json is up to date (run `npm run guide`)', () => {
	assert.equal(
		readFileSync( guide.OUT, 'utf8' ),
		guide.serialize( guide.build() )
	);
} );

test( 'guide limits match the code', () => {
	const compiler = src( 'includes/Tokens/Compiler.php' );
	assert.match(
		compiler,
		new RegExp( `FLUID_MIN_VW = ${ guide.FLUID.minViewport };` )
	);
	assert.match(
		compiler,
		new RegExp( `FLUID_MAX_VW = ${ guide.FLUID.maxViewport };` )
	);
	assert.match(
		compiler,
		new RegExp( `strlen\\( \\$value \\) > ${ guide.TOKEN_VALUE_MAX }` )
	);
	assert.match(
		src( 'src/css/generator.js' ),
		new RegExp( `value\\.length > ${ guide.CUSTOM_MAX }` )
	);
	assert.deepEqual(
		{ ...guide.MEDIA, desktop: '' },
		MEDIA,
		'breakpoint media queries'
	);
	// Texture lists, compared without whitespace or trailing commas.
	const squash = ( s ) =>
		s.replace( /\s+/g, '' ).replace( /,([\])])/g, '$1' );
	const list = guide.TEXTURES.map( ( t ) => `'${ t }'` ).join( ',' );
	assert.ok(
		squash( src( 'includes/Blocks/Render.php' ) ).includes(
			`BACKGROUND_TEXTURES=array(${ list })`
		)
	);
	assert.ok(
		squash( src( 'src/utils/wrapper.js' ) ).includes(
			`BACKGROUND_TEXTURES=[${ list }]`
		)
	);
} );
