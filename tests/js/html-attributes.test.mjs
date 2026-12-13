import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
	htmlAttributes,
	HTML_ATTRIBUTE_NAME,
} from '../../src/utils/wrapper.js';

const fixture = JSON.parse(
	readFileSync(
		new URL( '../fixtures/html-attributes.json', import.meta.url )
	)
);

test( 'html attributes: allow-list and values', () => {
	assert.deepEqual( htmlAttributes( fixture.input ), fixture.expected );
} );

test( 'html attribute name pattern matches PHP', () => {
	const php = readFileSync(
		new URL( '../../includes/Blocks/Render.php', import.meta.url ),
		'utf8'
	);
	const pattern = php.match( /HTML_ATTRIBUTE_NAME = '\/(.*)\/';/ )[ 1 ];
	assert.equal( pattern, HTML_ATTRIBUTE_NAME.source );
} );
