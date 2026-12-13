const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

test( 'custom HTML attributes from the Advanced tab', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const id = await insertBlock( page, 'mighty-press/heading', {
		content: 'Tracked',
	} );
	await page.evaluate(
		( clientId ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( clientId ),
		id
	);
	const popup = page.locator( '.mighty-press-quick-settings' );
	await popup.getByRole( 'tab', { name: 'Advanced' } ).click();
	const add = popup.getByRole( 'button', { name: 'Add HTML attribute' } );
	const names = popup.getByRole( 'textbox', { name: 'Attribute name' } );
	const values = popup.getByRole( 'textbox', { name: 'Attribute value' } );

	await add.click();
	await names.nth( 0 ).fill( 'data-track' );
	await values.nth( 0 ).fill( 'hero' );
	await add.click();
	await names.nth( 1 ).fill( 'aria-label' );
	await values.nth( 1 ).fill( 'Main title' );
	await add.click();
	await names.nth( 2 ).fill( 'onclick' );
	await values.nth( 2 ).fill( 'alert(1)' );
	await expect( popup.getByText( /^Not allowed/ ) ).toBeVisible();

	expect( ( await blockAttributes( page, id ) ).htmlAttributes ).toEqual( [
		{ name: 'data-track', value: 'hero' },
		{ name: 'aria-label', value: 'Main title' },
		{ name: 'onclick', value: 'alert(1)' },
	] );
	// The editor gets data-* only.
	const canvas = editorFrame( page ).locator( '.mighty-press-heading' );
	await expect( canvas ).toHaveAttribute( 'data-track', 'hero' );
	await expect( canvas ).not.toHaveAttribute( 'aria-label', 'Main title' );

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e HTML attributes',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	} );
	await page.goto( link );
	const heading = page.locator( '.mighty-press-heading' );
	await expect( heading ).toHaveAttribute( 'data-track', 'hero' );
	await expect( heading ).toHaveAttribute( 'aria-label', 'Main title' );
	expect( await heading.getAttribute( 'onclick' ) ).toBeNull();
	expect( errors ).toEqual( [] );
} );
