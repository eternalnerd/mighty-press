const { test, expect } = require( '@playwright/test' );
const { newPost, insertBlock, blockAttributes } = require( './helpers' );

test( 'saved post renders blocks and instance CSS on the front end', async ( {
	page,
} ) => {
	await newPost( page );
	const sectionId = await insertBlock( page, 'mighty-press/section' );
	const headingId = await page.evaluate( ( parent ) => {
		const block = window.wp.blocks.createBlock( 'mighty-press/heading', {
			content: 'Front end heading',
			colors: { text: { token: 'color.primary' } },
		} );
		window.wp.data
			.dispatch( 'core/block-editor' )
			.insertBlocks( block, 0, parent );
		return block.clientId;
	}, sectionId );
	await expect
		.poll(
			async () => ( await blockAttributes( page, headingId ) ).uniqueId
		)
		.toBeTruthy();
	const { uniqueId } = await blockAttributes( page, headingId );

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	} );

	await page.goto( link );
	const heading = page.locator( `.mighty-press-block-${ uniqueId }` );
	await expect( heading ).toHaveText( 'Front end heading' );
	await expect( heading ).toHaveClass( /mighty-press-heading/ );
	await expect( page.locator( '.mighty-press-section' ) ).toHaveCount( 1 );

	const css = await page
		.locator( 'style#mighty-press-instance-inline-css' )
		.textContent();
	expect( css ).toContain( `.mighty-press-block-${ uniqueId }` );
	expect( css ).toContain( 'var(--mighty-press-color-primary)' );

	// The token stylesheet defines the variable the instance CSS points at.
	const color = await heading.evaluate(
		( el ) => window.getComputedStyle( el ).color
	);
	const primary = await page.evaluate( () => {
		const probe = document.createElement( 'span' );
		probe.style.color = 'var(--mighty-press-color-primary)';
		document.body.append( probe );
		const value = window.getComputedStyle( probe ).color;
		probe.remove();
		return value;
	} );
	expect( color ).toBe( primary );

	// No editor library on the front end.
	await expect(
		page.locator( 'script[src*="mighty-press/build/editor.js"]' )
	).toHaveCount( 0 );
} );

test( 'settings page loads', async ( { page } ) => {
	const errors = [];
	page.on( 'pageerror', ( err ) => errors.push( err.message ) );
	await page.goto( '/wp-admin/options-general.php?page=mighty-press' );
	await expect( page.locator( 'h1' ) ).toContainText( 'MightyPress' );
	expect( errors ).toEqual( [] );
} );
