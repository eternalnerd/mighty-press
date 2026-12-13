import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { svgMarkup } from '../../src/utils/icon-markup.js';

const require = createRequire( import.meta.url );
const script = require( '../../scripts/icons.cjs' );
const icons = require( '../../schema/icons.json' );
const cases = require( '../fixtures/icons.json' );

test( 'schema/icons.json is up to date (run `npm run icons`)', () => {
	assert.equal(
		readFileSync( script.OUT, 'utf8' ),
		script.serialize( script.build() )
	);
} );

test( 'icon markup: JS and PHP are byte-identical', () => {
	const php = JSON.parse(
		execFileSync( 'php', [
			'-r',
			`define( 'ABSPATH', '/' );
			require 'includes/Blocks/Icons.php';
			$cases = json_decode( file_get_contents( 'tests/fixtures/icons.json' ), true );
			echo json_encode( array_map( fn( $c ) => \\MightyPress\\Blocks\\Icons::svg( $c['key'], $c['label'] ), $cases ) );`,
		] ).toString()
	);
	const js = cases.map( ( c ) =>
		svgMarkup(
			typeof c.key === 'string' && Object.hasOwn( icons, c.key )
				? icons[ c.key ]
				: undefined,
			c.label
		)
	);
	assert.deepEqual( js, php );
	assert.match(
		js[ 0 ],
		/^<svg class="mighty-press-icon"[^>]* aria-hidden="true"/
	);
	assert.match(
		js[ 1 ],
		/aria-label="Rated &quot;5&quot; &lt;stars&gt; &amp; more"/
	);
	assert.equal( js[ 2 ], '' );
	assert.equal( js[ 3 ], '' );
} );

test( 'icon bodies hold only drawing elements', () => {
	for ( const [ key, icon ] of Object.entries( icons ) ) {
		assert.match( key, /^[a-z0-9]+(?:-[a-z0-9]+)*$/ );
		assert.doesNotMatch(
			icon.body,
			/<(?!\/?(path|circle|rect|g|polygon|line|ellipse)\b)/,
			key
		);
		assert.doesNotMatch( icon.body, /\son\w+=|href|style=/i, key );
	}
} );
