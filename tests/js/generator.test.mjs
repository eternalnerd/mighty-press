import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { generate } from '../../src/css/generator.js';

const dir = new URL( '../fixtures/css/', import.meta.url );
const maps = new URL( '../../schema/blocks/', import.meta.url );

for ( const file of readdirSync( dir ).sort() ) {
	const fixture = JSON.parse( readFileSync( new URL( file, dir ) ) );
	const map = JSON.parse(
		readFileSync( new URL( fixture.map + '.json', maps ) )
	);
	test( `${ file }: ${ fixture.name }`, () => {
		assert.equal(
			generate( map, fixture.attributes, fixture.id, fixture.customCss ),
			fixture.expected
		);
	} );
}
