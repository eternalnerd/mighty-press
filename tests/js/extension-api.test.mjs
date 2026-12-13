import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import {
	API_VERSION,
	COMMON_ATTRIBUTES,
	isMightyBlock,
	styleMap,
} from '../../src/utils/blocks.js';

const src = ( file ) =>
	readFileSync( new URL( '../../' + file, import.meta.url ), 'utf8' );
const squash = ( s ) => s.replace( /\s+/g, '' ).replace( /,([\])])/g, '$1' );

test( 'API version matches PHP', () => {
	assert.match( API_VERSION, /^\d+\.\d+\.\d+$/ );
	assert.ok(
		src( 'includes/api.php' ).includes(
			`define( 'MIGHTY_PRESS_API_VERSION', '${ API_VERSION }' );`
		)
	);
} );

test( 'common attributes match PHP and every block declares them', () => {
	const php = Object.entries( COMMON_ATTRIBUTES )
		.map(
			( [ name, { type } ] ) => `'${ name }'=>array('type'=>'${ type }')`
		)
		.join( ',' );
	assert.ok(
		squash( src( 'includes/Blocks/Registry.php' ) ).includes(
			`COMMON_ATTRIBUTES=array(${ php })`
		),
		'Registry::COMMON_ATTRIBUTES'
	);
	const blocks = readdirSync(
		new URL( '../../src/blocks', import.meta.url )
	);
	for ( const block of blocks ) {
		const { attributes } = JSON.parse(
			src( `src/blocks/${ block }/block.json` )
		);
		for ( const [ name, schema ] of Object.entries( COMMON_ATTRIBUTES ) ) {
			assert.deepEqual(
				attributes[ name ],
				schema,
				`${ block }.${ name }`
			);
		}
	}
} );

test( 'isMightyBlock and styleMap', () => {
	globalThis.window = {
		mightyPress: {
			blocks: [ 'mighty-press/heading', 'acme/notice' ],
			styleMaps: { 'acme/notice': { base: 'acme-notice' } },
		},
	};
	assert.equal( isMightyBlock( 'mighty-press/heading' ), true );
	assert.equal( isMightyBlock( 'acme/notice' ), true );
	assert.equal( isMightyBlock( 'core/paragraph' ), false );
	assert.equal( isMightyBlock( undefined ), false );
	assert.deepEqual( styleMap( 'acme/notice' ), { base: 'acme-notice' } );
	assert.equal( styleMap( 'core/paragraph' ), undefined );
	globalThis.window = {};
	assert.equal( isMightyBlock( 'acme/notice' ), false );
} );

test( 'every stable export in standard 3.5 is exported by the editor library', () => {
	const standard = src( 'docs/DESIGN-STANDARD.md' );
	const section = standard.slice(
		standard.indexOf( '### 3.5 Extension API' ),
		standard.indexOf( '## 4. Design tokens' )
	);
	const js = section.slice( section.indexOf( 'Stable exports:' ) );
	const names = [ ...js.matchAll( /`([A-Za-z_]+)(?:\([^`]*\))?`/g ) ].map(
		( m ) => m[ 1 ]
	);
	assert.ok( names.length > 20, 'found the export list' );
	const files = [
		'src/components/panels.js',
		'src/components/inspector-tabs.js',
		'src/components/quick-settings.js',
		'src/components/fields.js',
		'src/components/token-controls.js',
		'src/components/box-control.js',
		'src/components/options.js',
		'src/utils/attributes.js',
		'src/utils/blocks.js',
		'src/hooks/index.js',
		'src/css/generator.js',
		'src/editor/block-props.js',
		'src/editor/query-loop.js',
		'src/utils/icons.js',
		'src/components/icon.js',
		'src/components/icon-picker.js',
		'src/utils/wrapper.js',
	]
		.map( src )
		.join( '\n' );
	const index = src( 'src/editor/index.js' );
	for ( const name of names.filter(
		( n ) => ! [ 'null', 'map', 'window' ].includes( n )
	) ) {
		assert.match(
			files,
			new RegExp(
				`export (?:function|const) ${ name }\\b|export \\{ ${ name } \\}`
			),
			name
		);
	}
	for ( const module of [
		'../components',
		'../hooks',
		'../utils/attributes',
		'../utils/blocks',
	] ) {
		assert.ok( index.includes( `export * from '${ module }'` ), module );
	}
	assert.ok(
		index.includes(
			"export { generate, selector, validId } from '../css/generator'"
		)
	);
} );

test( 'design guide matches the extension API', async () => {
	const { createRequire } = await import( 'node:module' );
	const guide = createRequire( import.meta.url )(
		'../../scripts/design-guide.cjs'
	);
	assert.equal( guide.API_VERSION, API_VERSION );
	assert.deepEqual(
		guide.COMMON_ATTRIBUTES,
		Object.keys( COMMON_ATTRIBUTES )
	);
} );
