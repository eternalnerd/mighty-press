const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

const background = ( locator ) =>
	locator.evaluate(
		( el ) =>
			el.ownerDocument.defaultView.getComputedStyle( el ).backgroundColor
	);

test( 'saved block styles: save, reuse, update everywhere, delete', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );
	const row = await insertBlock( page, 'mighty-press/row', { columns: 2 } );
	const [ first, second ] = await page.evaluate( async ( rowId ) => {
		await new Promise( ( resolve ) => setTimeout( resolve, 300 ) );
		return window.wp.data
			.select( 'core/block-editor' )
			.getBlockOrder( rowId );
	}, row );
	const select = ( id ) =>
		page.evaluate(
			( clientId ) =>
				window.wp.data
					.dispatch( 'core/block-editor' )
					.selectBlock( clientId ),
			id
		);
	const popup = page.locator( '.mighty-press-quick-settings' );
	const openPanel = async () => {
		await popup.getByRole( 'tab', { name: 'Style' } ).click();
		const toggle = popup.getByRole( 'button', {
			name: 'Block style',
			exact: true,
		} );
		if ( ( await toggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await toggle.click();
		}
	};
	const columns = editorFrame( page ).locator( '.mighty-press-column' );

	// Style the first column, then save its look as a style.
	await page.evaluate(
		( id ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.updateBlockAttributes( id, {
					colors: { background: { token: 'color.surface' } },
					shadow: { token: 'shadow.md' },
				} ),
		first
	);
	await select( first );
	await openPanel();
	await popup.getByLabel( 'New style name' ).fill( 'E2E card' );
	await popup.getByRole( 'button', { name: 'Save as a style' } ).click();
	await expect
		.poll( async () => ( await blockAttributes( page, first ) ).blockStyle )
		.toMatch( /^e2e-card(-\d+)?$/ );
	const key = ( await blockAttributes( page, first ) ).blockStyle;
	// The look moved into the style; the block only points at it.
	expect( ( await blockAttributes( page, first ) ).colors ).toBeUndefined();
	await expect
		.poll( () => background( columns.nth( 0 ) ) )
		.toBe( 'rgb(246, 248, 250)' );

	// Reuse it on the second column.
	await select( second );
	await openPanel();
	await popup
		.getByRole( 'combobox', { name: 'Block style' } )
		.selectOption( key );
	await expect
		.poll( () => background( columns.nth( 1 ) ) )
		.toBe( 'rgb(246, 248, 250)' );

	// Change the second column, then push the change into the style.
	// Column background color lives in the Background panel (standard 6.7).
	const colorsToggle = popup.getByRole( 'button', {
		name: 'Background',
		exact: true,
	} );
	if ( ( await colorsToggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await colorsToggle.click();
	}
	await popup
		.locator( '.mighty-press-field', { hasText: 'Background color' } )
		.getByRole( 'button', { name: 'accent', exact: true } )
		.click();
	expect( ( await blockAttributes( page, second ) ).colors ).toEqual( {
		background: { token: 'color.accent' },
	} );
	await expect(
		popup.getByText( 'This block changes 1 setting from the style.' )
	).toBeVisible();
	await popup.getByRole( 'button', { name: 'Update style' } ).click();
	await expect
		.poll( async () => ( await blockAttributes( page, second ) ).colors )
		.toBeUndefined();
	// Both columns follow the style.
	await expect
		.poll( () => background( columns.nth( 0 ) ) )
		.toBe( 'rgb(217, 119, 6)' );
	expect( await background( columns.nth( 1 ) ) ).toBe( 'rgb(217, 119, 6)' );

	// Front end renders the style too.
	const link = await page.evaluate( async () => {
		const { dispatch, select: sel } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e block styles',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return sel( 'core/editor' ).getPermalink();
	} );
	const editor = page.url();
	await page.goto( link );
	const front = page.locator( '.mighty-press-column' );
	expect( await background( front.nth( 0 ) ) ).toBe( 'rgb(217, 119, 6)' );
	expect( await background( front.nth( 1 ) ) ).toBe( 'rgb(217, 119, 6)' );
	const shadow = await front
		.nth( 1 )
		.evaluate( ( el ) => window.getComputedStyle( el ).boxShadow );
	expect( shadow ).not.toBe( 'none' );

	// Delete the style (two clicks).
	await page.goto( editor );
	await page.waitForFunction(
		() => window.wp?.data?.select( 'core/block-editor' )?.getBlocks().length
	);
	const firstId = await page.evaluate(
		() =>
			window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
				.innerBlocks[ 0 ].clientId
	);
	await select( firstId );
	await openPanel();
	const del = popup.getByRole( 'button', { name: 'Delete style' } );
	await del.click();
	await popup
		.getByRole( 'button', {
			name: 'Click again to delete for every block',
		} )
		.click();
	await expect
		.poll(
			async () => ( await blockAttributes( page, firstId ) ).blockStyle
		)
		.toBeUndefined();
	expect( errors ).toEqual( [] );
} );
