import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Folders the plugin reads at runtime must ship in mighty-press.zip
// (package.json "files", used by `npm run zip`).
test( 'the release zip includes every runtime folder', () => {
	const { files } = JSON.parse(
		readFileSync( new URL( '../../package.json', import.meta.url ), 'utf8' )
	);
	for ( const dir of [
		'includes',
		'build',
		'patterns',
		'schema',
		'tokens',
	] ) {
		assert.ok( files.includes( dir ), `${ dir } is missing from "files"` );
	}
} );
