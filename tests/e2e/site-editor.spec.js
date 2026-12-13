const { test, expect } = require( '@playwright/test' );
const { editorFrame } = require( './helpers' );

/**
 * Site Editor support (standard 6.14): MightyPress blocks in a template part
 * get their editor UI and instance CSS, and the front end matches.
 */
test( 'MightyPress blocks in a header template part', async ( { page } ) => {
	const errors = [];
	page.on( 'pageerror', ( err ) => errors.push( err.message ) );
	await page.goto( '/wp-admin/' );
	const theme = await page.evaluate( () =>
		window.wp.apiFetch( { path: '/wp/v2/themes?status=active' } )
	);
	test.skip( ! theme[ 0 ]?.is_block_theme, 'Needs a block theme.' );
	const id = `${ theme[ 0 ].stylesheet }//header`;

	await page.goto(
		`/wp-admin/site-editor.php?postType=wp_template_part&postId=${ encodeURIComponent(
			id
		) }&canvas=edit`
	);
	await page.waitForFunction(
		() =>
			window.wp?.data?.select( 'core/block-editor' )?.getBlockCount() >
				0 && window.mightyPress?.editor
	);
	await page.evaluate( () =>
		window.wp.data
			.dispatch( 'core/preferences' )
			.set( 'core/edit-site', 'welcomeGuide', false )
	);
	try {
		await page.evaluate( () => {
			const { createBlock } = window.wp.blocks;
			const editor = window.wp.data.dispatch( 'core/block-editor' );
			editor.insertBlocks(
				createBlock( 'mighty-press/live-indicator', {
					uniqueId: 'e2e-site-editor',
					label: 'Site editor check',
					colors: { text: { custom: '#b00b1e' } },
				} ),
				0
			);
		} );
		const frame = editorFrame( page );
		const indicator = frame.locator(
			'.mighty-press-block-e2e-site-editor'
		);
		await expect( indicator ).toBeVisible();
		await expect( indicator ).toHaveCSS( 'color', 'rgb(176, 11, 30)' );

		// Our Inspector tabs show for the selected block.
		await expect(
			page.getByRole( 'tab', { name: 'Style' } )
		).toBeVisible();

		await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			const record = select( 'core' )
				.__experimentalGetDirtyEntityRecords()
				.find( ( r ) => r.name === 'wp_template_part' );
			await dispatch( 'core' ).saveEditedEntityRecord(
				record.kind,
				record.name,
				record.key
			);
		} );

		await page.goto( '/' );
		const front = page.locator( '.mighty-press-block-e2e-site-editor' );
		await expect( front ).toHaveText( 'Site editor check' );
		await expect( front ).toHaveCSS( 'color', 'rgb(176, 11, 30)' );
	} finally {
		// Revert to the theme's header.
		await page.goto( '/wp-admin/' );
		await page.evaluate(
			( partId ) =>
				window.wp
					.apiFetch( {
						path: `/wp/v2/template-parts/${ partId }?force=true`,
						method: 'DELETE',
					} )
					.catch( () => null ),
			id
		);
	}
	expect( errors ).toEqual( [] );
} );
