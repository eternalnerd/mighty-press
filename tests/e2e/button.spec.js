const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	blockAttributes,
	publish,
} = require( './helpers' );

test( 'button: icon, size and toolbar link', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const id = await page.evaluate( () => {
		const { createBlock } = window.wp.blocks;
		const first = createBlock( 'mighty-press/button', {
			text: 'Listen live',
		} );
		const iconOnly = createBlock( 'mighty-press/button', {
			text: '',
			icon: 'play',
			iconLabel: 'Play',
		} );
		window.wp.data
			.dispatch( 'core/block-editor' )
			.insertBlocks(
				createBlock( 'mighty-press/buttons', {}, [ first, iconOnly ] )
			);
		return first.clientId;
	} );
	await page.evaluate(
		( clientId ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( clientId ),
		id
	);

	const popup = page.locator( '.mighty-press-quick-settings' );
	await popup.getByRole( 'tab', { name: 'Content' } ).click();
	const iconPanel = popup.getByRole( 'button', {
		name: 'Icon',
		exact: true,
	} );
	if ( ( await iconPanel.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await iconPanel.click();
	}
	await popup.getByRole( 'option', { name: 'arrow right' } ).click();
	await popup
		.getByRole( 'combobox', { name: 'Size' } )
		.selectOption( 'small' );

	const button = editorFrame( page )
		.locator( '.mighty-press-button' )
		.first();
	await expect( button ).toHaveClass( /mighty-press-button--small/ );
	await expect( button.locator( 'svg.mighty-press-icon' ) ).toHaveCount( 1 );

	// Link from the block toolbar.
	await editorFrame( page )
		.locator( '.mighty-press-button__text' )
		.first()
		.click();
	await page
		.getByRole( 'toolbar', { name: 'Block tools' } )
		.getByRole( 'button', { name: 'Link', exact: true } )
		.click();
	const input = page.getByRole( 'combobox', { name: /search|url|link/i } );
	await input.fill( 'https://example.com/live' );
	await input.press( 'Enter' );
	await expect
		.poll( async () => ( await blockAttributes( page, id ) ).url )
		.toBe( 'https://example.com/live' );

	await page.goto( await publish( page, 'MightyPress e2e button' ) );
	const front = page.locator( '.mighty-press-button' );
	await expect( front.first() ).toHaveAttribute(
		'href',
		'https://example.com/live'
	);
	await expect( front.first() ).toHaveClass( /mighty-press-button--small/ );
	// Icon after the text, decorative.
	await expect(
		front.first().locator( '.mighty-press-button__text + svg' )
	).toHaveAttribute( 'aria-hidden', 'true' );
	// Icon-only button: the icon carries the name.
	await expect( front.nth( 1 ).locator( 'svg' ) ).toHaveAttribute(
		'aria-label',
		'Play'
	);
	expect( errors ).toEqual( [] );
} );
