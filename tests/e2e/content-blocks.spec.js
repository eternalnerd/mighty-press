const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, publish } = require( './helpers' );

// A tiny PNG so the test needs no upload.
const PNG =
	'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

test( 'image, card, icon and icon list', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	await page.evaluate( ( src ) => {
		const { createBlock } = window.wp.blocks;
		const insert = ( block ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( block );
		insert(
			createBlock( 'mighty-press/image', {
				url: src,
				alt: 'Studio',
				caption: 'On air',
				aspectRatio: { desktop: '16/9', mobile: '1/1' },
				glow: { color: { token: 'color.accent' }, size: 30 },
				href: 'https://example.com/studio',
			} )
		);
		insert(
			createBlock(
				'mighty-press/card',
				{
					url: 'https://example.com/show',
					linkLabel: 'Open the show',
					orientation: { desktop: 'horizontal' },
				},
				[
					createBlock( 'mighty-press/heading', {
						content: 'Card title',
						level: 3,
					} ),
					createBlock( 'mighty-press/text', {
						content: 'Card text',
					} ),
				]
			)
		);
		insert(
			createBlock( 'mighty-press/icon', {
				icon: 'audio',
				label: 'Listen',
				shape: 'circle',
				size: 64,
			} )
		);
		insert(
			createBlock( 'mighty-press/icon-list', { icon: 'arrow-right' }, [
				createBlock( 'mighty-press/icon-list-item', { text: 'One' } ),
				createBlock( 'mighty-press/icon-list-item', {
					text: 'Two',
					icon: 'star-filled',
				} ),
			] )
		);
	}, PNG );

	const frame = editorFrame( page );
	await expect( frame.locator( '.mighty-press-image__img' ) ).toHaveCSS(
		'aspect-ratio',
		'16 / 9'
	);
	await expect( frame.locator( '.mighty-press-card' ) ).toHaveCSS(
		'flex-direction',
		'row'
	);
	await expect(
		frame.locator( '.mighty-press-icon-block svg' )
	).toHaveAttribute( 'aria-label', 'Listen' );
	await expect(
		frame.locator( '.mighty-press-icon-list-item svg' )
	).toHaveCount( 2 );

	await page.goto( await publish( page, 'MightyPress e2e content blocks' ) );
	const figure = page.locator( 'figure.mighty-press-image' );
	await expect( figure ).toHaveClass( /has-glow/ );
	await expect( figure.locator( 'img' ) ).toHaveAttribute( 'alt', 'Studio' );
	await expect( figure.locator( 'a' ) ).toHaveAttribute(
		'href',
		'https://example.com/studio'
	);
	await expect( figure.locator( 'figcaption' ) ).toHaveText( 'On air' );
	await expect( figure.locator( 'img' ) ).toHaveCSS(
		'filter',
		/drop-shadow/
	);

	const card = page.locator( '.mighty-press-card' );
	await expect( card ).toHaveCSS( 'flex-direction', 'row' );
	await expect(
		card.getByRole( 'link', { name: 'Open the show' } )
	).toHaveAttribute( 'href', 'https://example.com/show' );

	const icon = page.locator( '.mighty-press-icon-block' );
	await expect( icon ).toHaveClass( /is-shape-circle/ );
	await expect( icon.locator( '.mighty-press-icon-block__inner' ) ).toHaveCSS(
		'font-size',
		'64px'
	);

	const items = page.locator( '.mighty-press-icon-list > li' );
	await expect( items ).toHaveText( [ 'One', 'Two' ] );
	// The first item uses the list icon, the second its own: different paths.
	const paths = await items
		.locator( 'svg' )
		.evaluateAll( ( svgs ) => svgs.map( ( svg ) => svg.innerHTML ) );
	expect( paths[ 0 ] ).not.toEqual( paths[ 1 ] );

	// Mobile: square image; the card inherits the desktop orientation.
	await page.setViewportSize( { width: 390, height: 800 } );
	await expect( figure.locator( 'img' ) ).toHaveCSS(
		'aspect-ratio',
		'1 / 1'
	);
	await expect( card ).toHaveCSS( 'flex-direction', 'row' );
	expect( errors ).toEqual( [] );
} );
