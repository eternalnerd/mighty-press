const { test, expect } = require( '@playwright/test' );
const { newPost } = require( './helpers' );

/**
 * Insert a block tree, switch it to another block type, return the result.
 *
 * @param {import('@playwright/test').Page} page Page.
 * @param {Array}                           tree [ name, attrs, inner[] ].
 * @param {string}                          to   Target block name.
 */
const transform = ( page, tree, to ) =>
	page.evaluate(
		( [ source, target ] ) => {
			const { createBlock, switchToBlockType } = window.wp.blocks;
			const make = ( [ name, attrs, inner = [] ] ) =>
				createBlock( name, attrs, inner.map( make ) );
			const result = switchToBlockType( make( source ), target );
			const plain = ( block ) => ( {
				name: block.name,
				attributes: Object.fromEntries(
					Object.entries( block.attributes ).map( ( [ k, v ] ) => [
						k,
						v && typeof v === 'object' && v.toHTMLString
							? v.toHTMLString()
							: v,
					] )
				),
				inner: block.innerBlocks.map( plain ),
			} );
			return result ? result.map( plain ) : null;
		},
		[ tree, to ]
	);

test( 'core text blocks and MightyPress blocks convert both ways', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );

	const [ heading ] = await transform(
		page,
		[
			'core/heading',
			{
				content: 'Hi <strong>there</strong>',
				level: 3,
				style: { typography: { textAlign: 'center' } },
				anchor: 'top',
			},
		],
		'mighty-press/heading'
	);
	expect( heading.attributes ).toMatchObject( {
		content: 'Hi <strong>there</strong>',
		level: 3,
		textAlign: { desktop: 'center' },
		anchor: 'top',
	} );

	const [ back ] = await transform(
		page,
		[
			'mighty-press/heading',
			{ content: 'Back', level: 4, textAlign: { desktop: 'right' } },
		],
		'core/heading'
	);
	expect( back.attributes ).toMatchObject( {
		content: 'Back',
		level: 4,
		style: { typography: { textAlign: 'right' } },
	} );

	const [ text ] = await transform(
		page,
		[
			'core/paragraph',
			{
				content: 'Some <em>words</em>',
				style: { typography: { textAlign: 'right' } },
			},
		],
		'mighty-press/text'
	);
	expect( text.attributes ).toMatchObject( {
		content: 'Some <em>words</em>',
		textAlign: { desktop: 'right' },
	} );
	const [ paragraph ] = await transform(
		page,
		[ 'mighty-press/text', { content: 'Plain' } ],
		'core/paragraph'
	);
	expect( paragraph.attributes.content ).toBe( 'Plain' );

	const [ buttons ] = await transform(
		page,
		[
			'core/buttons',
			{},
			[
				[
					'core/button',
					{
						text: 'Listen',
						url: 'https://example.com',
						linkTarget: '_blank',
						rel: 'noopener',
					},
				],
				[ 'core/button', { text: 'More' } ],
			],
		],
		'mighty-press/buttons'
	);
	expect( buttons.inner.map( ( b ) => b.name ) ).toEqual( [
		'mighty-press/button',
		'mighty-press/button',
	] );
	expect( buttons.inner[ 0 ].attributes ).toMatchObject( {
		text: 'Listen',
		url: 'https://example.com',
		opensInNewTab: true,
		rel: 'noopener',
	} );
	const [ core ] = await transform(
		page,
		[
			'mighty-press/buttons',
			{},
			[ [ 'mighty-press/button', { text: 'Go', url: '/go' } ] ],
		],
		'core/buttons'
	);
	expect( core.inner[ 0 ] ).toMatchObject( {
		name: 'core/button',
		attributes: { text: 'Go', url: '/go' },
	} );
	expect( errors ).toEqual( [] );
} );
