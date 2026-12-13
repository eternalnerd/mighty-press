const { test, expect } = require( '@playwright/test' );
const {
	publish,
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

/**
 * The example add-on (examples/acme-notice) built on the public extension API
 * (standard 3.5). Skipped where it isn't installed and active.
 */
test( 'an add-on block works like a MightyPress block', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const ready = await page.evaluate(
		() => !! window.wp.blocks.getBlockType( 'acme/notice' )
	);
	test.skip( ! ready, 'examples/acme-notice is not active' );

	expect(
		await page.evaluate( () => window.mightyPress.editor.API_VERSION )
	).toMatch( /^1\.\d+\.\d+$/ );

	const id = await insertBlock( page, 'acme/notice', {
		message: 'Doors open at seven',
	} );
	await page.evaluate(
		( clientId ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( clientId ),
		id
	);

	// Shared attributes were added server side; uniqueId got assigned.
	await expect
		.poll( async () => ( await blockAttributes( page, id ) ).uniqueId )
		.toMatch( /^[a-z0-9]+$/ );

	// The quick settings pop-up and shared tabs show for add-on blocks too.
	const popup = page.locator( '.mighty-press-quick-settings' );
	await popup.getByRole( 'tab', { name: 'Style' } ).click();
	await expect(
		popup.getByRole( 'button', { name: 'Block style' } )
	).toBeVisible();
	await popup.getByRole( 'tab', { name: 'Advanced' } ).click();
	await expect(
		popup.getByRole( 'button', { name: 'Add HTML attribute' } )
	).toBeVisible();

	// Instance CSS from the registered style map, live in the editor.
	await page.evaluate(
		( clientId ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.updateBlockAttributes( clientId, {
					colors: { background: { token: 'color.accent' } },
					htmlAttributes: [ { name: 'data-acme', value: 'yes' } ],
				} ),
		id
	);
	const accent = async ( frame ) =>
		frame.evaluate( () => {
			const probe = document.createElement( 'div' );
			probe.style.backgroundColor = 'var(--mighty-press-color-accent)';
			document.body.append( probe );
			const color = window.getComputedStyle( probe ).backgroundColor;
			probe.remove();
			return color;
		} );
	const frame = editorFrame( page );
	const notice = frame.locator( '.acme-notice' );
	await expect( notice ).toHaveAttribute( 'data-acme', 'yes' );
	await expect( notice ).toHaveCSS(
		'background-color',
		await accent( notice )
	);

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e add-on block',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	} );
	await page.goto( link );
	const front = page.locator( '.acme-notice' );
	await expect( front ).toHaveText( 'Doors open at seven' );
	await expect( front ).toHaveAttribute( 'role', 'note' );
	await expect( front ).toHaveAttribute( 'data-acme', 'yes' );
	await expect( front ).toHaveClass( /mighty-press-block-[a-z0-9]+/ );
	await expect( front ).toHaveCSS(
		'background-color',
		await accent( front )
	);
	expect( errors ).toEqual( [] );
} );

test( 'an add-on block built with wp-scripts and JSX', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const ready = await page.evaluate( () => {
		const type = window.wp.blocks.getBlockType( 'acme/callout' );
		return !! type;
	} );
	test.skip( ! ready, 'examples/acme-notice (built) is not active' );

	// The build lists the shared editor library as a dependency.
	expect(
		await page.evaluate( () =>
			Array.from( document.scripts ).some( ( s ) =>
				/mighty-press\/build\/editor\.js/.test( s.src )
			)
		)
	).toBe( true );

	await page.evaluate( () => {
		const { createBlock } = window.wp.blocks;
		window.wp.data.dispatch( 'core/block-editor' ).insertBlocks(
			createBlock(
				'acme/callout',
				{
					title: 'Heads up',
					colors: { title: { token: 'color.accent' } },
				},
				[
					createBlock( 'mighty-press/text', {
						content: 'Inside the callout',
					} ),
				]
			)
		);
	} );
	const callout = editorFrame( page ).locator( '.acme-callout' );
	await expect( callout.locator( '.acme-callout__title' ) ).toHaveText(
		'Heads up'
	);

	const link = await publish( page, 'MightyPress e2e add-on callout' );
	await page.goto( link );
	const front = page.locator( '.acme-callout' );
	await expect( front ).toHaveAttribute( 'role', 'note' );
	await expect( front.locator( '.acme-callout__body' ) ).toContainText(
		'Inside the callout'
	);
	const [ title, accent ] = await front
		.locator( '.acme-callout__title' )
		.evaluate( ( el ) => {
			const probe = document.createElement( 'span' );
			probe.style.color = 'var(--mighty-press-color-accent)';
			document.body.append( probe );
			const result = [
				window.getComputedStyle( el ).color,
				window.getComputedStyle( probe ).color,
			];
			probe.remove();
			return result;
		} );
	expect( title ).toBe( accent );
	expect( errors ).toEqual( [] );
} );
