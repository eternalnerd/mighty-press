const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
	openBlockSidebar,
} = require( './helpers' );

const BLOCKS = [
	'section',
	'row',
	'column',
	'heading',
	'text',
	'buttons',
	'button',
	'spacer',
];

test.describe( 'block editor', () => {
	let errors;

	test.beforeEach( async ( { page } ) => {
		errors = [];
		await newPost( page, errors );
	} );

	test.afterEach( () => {
		expect( errors, 'console errors' ).toEqual( [] );
	} );

	test( 'loads the shared editor library once and registers every block', async ( {
		page,
	} ) => {
		const scripts = await page
			.locator( 'script[src*="mighty-press/build/editor.js"]' )
			.count();
		expect( scripts ).toBe( 1 );

		const registered = await page.evaluate( () =>
			window.wp.blocks
				.getBlockTypes()
				.map( ( b ) => b.name )
				.filter( ( n ) => n.startsWith( 'mighty-press/' ) )
		);
		for ( const name of BLOCKS ) {
			expect( registered ).toContain( `mighty-press/${ name }` );
		}
		// Token data and the library share window.mightyPress.
		expect(
			await page.evaluate( () => [
				typeof window.mightyPress.editor.useMightyBlockProps,
				typeof window.mightyPress.tokens.color,
			] )
		).toEqual( [ 'function', 'object' ] );
	} );

	test( 'sidebar has Content / Style / Advanced tabs', async ( { page } ) => {
		await insertBlock( page, 'mighty-press/heading', { content: 'Hello' } );
		await openBlockSidebar( page );
		const tabs = page.locator(
			'.mighty-press-inspector-tabs [role="tab"]'
		);
		await expect( tabs ).toHaveText( [ 'Content', 'Style', 'Advanced' ] );
	} );

	test( 'color swatch writes a token and live instance CSS', async ( {
		page,
	} ) => {
		const clientId = await insertBlock( page, 'mighty-press/heading', {
			content: 'Hello',
		} );
		await openBlockSidebar( page );
		await page.getByRole( 'tab', { name: 'Style' } ).click();
		const colors = page.getByRole( 'button', { name: 'Colors' } );
		if ( ( await colors.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await colors.click();
		}

		const swatch = page.locator( '.mighty-press-swatch' ).first();
		const token = `color.${ await swatch.getAttribute( 'aria-label' ) }`;
		await swatch.click();

		const attrs = await blockAttributes( page, clientId );
		expect( attrs.uniqueId ).toMatch( /^[a-z0-9]{8}$/ );
		expect( attrs.colors.text ).toEqual( { token } );

		const style = editorFrame( page ).locator(
			`style#mighty-press-css-${ clientId }`
		);
		const variable = `var(--mighty-press-${ token.replace( '.', '-' ) })`;
		await expect( style ).toHaveCount( 1 );
		expect( await style.textContent() ).toContain(
			`.mighty-press-block-${ attrs.uniqueId }`
		);
		expect( await style.textContent() ).toContain( variable );
	} );

	test( 'duplicating a block gives the copy a new uniqueId', async ( {
		page,
	} ) => {
		const clientId = await insertBlock( page, 'mighty-press/text', {
			content: 'Copy me',
		} );
		await expect
			.poll(
				async () => ( await blockAttributes( page, clientId ) ).uniqueId
			)
			.toBeTruthy();

		const ids = await page.evaluate( async ( id ) => {
			const { dispatch, select } = window.wp.data;
			await dispatch( 'core/block-editor' ).duplicateBlocks( [ id ] );
			return select( 'core/block-editor' ).getBlockOrder();
		}, clientId );
		expect( ids ).toHaveLength( 2 );

		await expect
			.poll( async () => {
				const [ a, b ] = await Promise.all(
					ids.map( ( id ) => blockAttributes( page, id ) )
				);
				return a.uniqueId && b.uniqueId && a.uniqueId !== b.uniqueId;
			} )
			.toBe( true );
	} );

	test( 'device switcher drives the editor preview device', async ( {
		page,
	} ) => {
		await insertBlock( page, 'mighty-press/heading', { content: 'Hello' } );
		await openBlockSidebar( page );
		await page.getByRole( 'tab', { name: 'Style' } ).click();
		await page
			.locator( '.mighty-press-device-switcher' )
			.first()
			.getByRole( 'button', { name: 'Tablet' } )
			.click();
		expect(
			await page.evaluate( () =>
				window.wp.data.select( 'core/editor' ).getDeviceType()
			)
		).toBe( 'Tablet' );
		await expect(
			page
				.locator( '.mighty-press-device-switcher' )
				.first()
				.getByRole( 'button', { name: 'Tablet' } )
		).toHaveAttribute( 'aria-pressed', 'true' );
	} );
} );
