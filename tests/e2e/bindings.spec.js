const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

test( 'blocks take values from binding sources', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const siteName = await page.evaluate(
		() => window.mightyPress.siteFields.name.value
	);
	expect( siteName ).toBeTruthy();

	const heading = await insertBlock( page, 'mighty-press/heading', {
		content: 'Fallback',
		metadata: {
			bindings: {
				content: {
					source: 'mighty-press/site',
					args: { key: 'name' },
				},
			},
		},
	} );
	const buttons = await insertBlock( page, 'mighty-press/buttons' );
	const button = await page.evaluate( async ( parent ) => {
		const { dispatch, select } = window.wp.data;
		await new Promise( ( resolve ) => setTimeout( resolve, 300 ) );
		const id = select( 'core/block-editor' ).getBlockOrder( parent )[ 0 ];
		dispatch( 'core/block-editor' ).updateBlockAttributes( id, {
			text: 'Read it',
			metadata: {
				bindings: {
					url: {
						source: 'core/post-data',
						args: { field: 'link' },
					},
				},
			},
		} );
		return id;
	}, buttons );

	// The canvas shows the bound value; the stored attribute is untouched.
	await expect(
		editorFrame( page ).locator( '.mighty-press-heading' )
	).toHaveText( siteName );
	expect( ( await blockAttributes( page, heading ) ).content ).toBe(
		'Fallback'
	);

	// Core's Attributes panel lists the connection in the block sidebar.
	await page.evaluate(
		( id ) =>
			window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id ),
		heading
	);
	await page.evaluate( () =>
		window.wp.data
			.dispatch( 'core/edit-post' )
			.openGeneralSidebar( 'edit-post/block' )
	);
	await expect(
		page
			.locator( '.block-editor-block-inspector' )
			.getByText( 'Site title', { exact: true } )
	).toBeVisible();

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e bindings',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	} );
	await page.goto( link );
	await expect( page.locator( '.mighty-press-heading' ) ).toHaveText(
		siteName
	);
	const href = await page
		.locator( '.mighty-press-button' )
		.getAttribute( 'href' );
	expect( new URL( href ).pathname ).toBe( new URL( page.url() ).pathname );
	expect( button ).toBeTruthy();
	expect( errors ).toEqual( [] );
} );
