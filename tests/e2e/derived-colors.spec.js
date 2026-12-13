const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

test( 'a token color at reduced opacity (color-mix)', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const row = await insertBlock( page, 'mighty-press/row', { columns: 1 } );
	const column = await page.evaluate( async ( rowId ) => {
		const { select, dispatch } = window.wp.data;
		// The row's template adds its column on the next tick.
		await new Promise( ( resolve ) => setTimeout( resolve, 300 ) );
		const id = select( 'core/block-editor' ).getBlockOrder( rowId )[ 0 ];
		dispatch( 'core/block-editor' ).selectBlock( id );
		return id;
	}, row );

	const popup = page.locator( '.mighty-press-quick-settings' );
	await popup.getByRole( 'tab', { name: 'Style' } ).click();
	// Column background color lives in the Background panel (standard 6.7).
	await popup
		.getByRole( 'button', { name: 'Background', exact: true } )
		.click();
	const field = popup.locator( '.mighty-press-field', {
		hasText: 'Background color',
	} );
	// No slider until a token is picked.
	await expect(
		field.getByRole( 'slider', { name: 'Opacity' } )
	).toHaveCount( 0 );
	await field.getByRole( 'button', { name: 'accent', exact: true } ).click();
	const slider = field.getByRole( 'spinbutton', { name: 'Opacity' } );
	await slider.fill( '20' );
	await slider.press( 'Enter' );
	await expect
		.poll(
			async () =>
				( await blockAttributes( page, column ) ).colors?.background
		)
		.toEqual( { token: 'color.accent', alpha: 20 } );

	const background = await editorFrame( page )
		.locator( '.mighty-press-column' )
		.evaluate(
			( el ) =>
				el.ownerDocument.defaultView.getComputedStyle( el )
					.backgroundColor
		);
	// Accent #d97706 at 20%.
	expect( background ).toMatch(
		/^(color\(srgb 0\.85\d* 0\.46\d* 0\.02\d* \/ 0\.2\)|rgba\(217, 119, 6, 0\.2\))$/
	);

	// Back to 100% stores the plain token again.
	await slider.fill( '100' );
	await slider.press( 'Enter' );
	await expect
		.poll(
			async () =>
				( await blockAttributes( page, column ) ).colors?.background
		)
		.toEqual( { token: 'color.accent' } );
	expect( errors ).toEqual( [] );
} );
