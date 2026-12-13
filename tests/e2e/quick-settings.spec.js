const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

const popup = ( page ) => page.locator( '.mighty-press-quick-settings' );

const setSidebar = ( page, open ) =>
	page.evaluate( ( isOpen ) => {
		const iface = window.wp.data.dispatch( 'core/interface' );
		if ( isOpen ) {
			iface.enableComplementaryArea( 'core', 'edit-post/block' );
		} else {
			iface.disableComplementaryArea( 'core' );
		}
	}, open );

const setAutoOpen = ( page, value ) =>
	page.evaluate(
		( v ) =>
			window.wp.data
				.dispatch( 'core/preferences' )
				.set( 'mighty-press', 'quickSettingsAutoOpen', v ),
		value
	);

const selectBlock = ( page, clientId ) =>
	page.evaluate(
		( id ) =>
			window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id ),
		clientId
	);

const activeSidebar = ( page ) =>
	page.evaluate( () =>
		window.wp.data
			.select( 'core/interface' )
			.getActiveComplementaryArea( 'core' )
	);

test.describe( 'quick settings pop-up', () => {
	let errors;

	test.beforeEach( async ( { page } ) => {
		errors = [];
		await newPost( page, errors );
		await setSidebar( page, false );
		await setAutoOpen( page, true );
	} );

	test.afterEach( async ( { page } ) => {
		// Leave the shared user preferences as WordPress defaults them.
		await setAutoOpen( page, true );
		await setSidebar( page, true );
		expect( errors, 'console errors' ).toEqual( [] );
	} );

	test( 'clicking a block opens its settings next to it', async ( {
		page,
	} ) => {
		await insertBlock( page, 'mighty-press/heading', {
			content: 'Click me',
		} );
		await selectBlock( page, null );
		await expect( popup( page ) ).toHaveCount( 0 );

		const heading = editorFrame( page ).locator( '.mighty-press-heading' );
		await heading.click();
		await page.mouse.move( 10, 10 );

		await expect( popup( page ) ).toBeVisible();
		await expect(
			popup( page ).locator( '.mighty-press-quick-settings__title' )
		).toHaveText( 'Advanced Heading' );
		await expect( popup( page ).getByRole( 'tab' ) ).toHaveText( [
			'Content',
			'Style',
			'Advanced',
		] );
		await expect(
			page.getByRole( 'dialog', { name: 'Advanced Heading' } )
		).toBeVisible();
	} );

	test( 'changing a setting in the pop-up updates the block', async ( {
		page,
	} ) => {
		const clientId = await insertBlock( page, 'mighty-press/heading', {
			content: 'Hello',
		} );
		await expect( popup( page ) ).toBeVisible();
		await popup( page ).getByRole( 'tab', { name: 'Style' } ).click();
		const colors = popup( page ).getByRole( 'button', { name: 'Colors' } );
		if ( ( await colors.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
			await colors.click();
		}
		const swatch = popup( page ).locator( '.mighty-press-swatch' ).first();
		const token = `color.${ await swatch.getAttribute( 'aria-label' ) }`;
		await swatch.click();

		expect(
			( await blockAttributes( page, clientId ) ).colors.text
		).toEqual( {
			token,
		} );
		// Still open and still on this block after the change.
		await expect( popup( page ) ).toBeVisible();
	} );

	test( 'hides while typing and comes back on mouse move', async ( {
		page,
	} ) => {
		await insertBlock( page, 'mighty-press/text', { content: 'Type' } );
		await expect( popup( page ) ).toBeVisible();
		await editorFrame( page ).locator( '.mighty-press-text' ).click();
		await page.keyboard.type( ' more' );
		await expect( popup( page ) ).toHaveCount( 0 );
		await page.mouse.move( 200, 200 );
		await page.mouse.move( 260, 240 );
		await expect( popup( page ) ).toBeVisible();
	} );

	test( 'close button, Escape and the toolbar cog', async ( { page } ) => {
		await insertBlock( page, 'mighty-press/heading', { content: 'Hi' } );
		await expect( popup( page ) ).toBeVisible();

		await popup( page ).getByRole( 'button', { name: 'Close' } ).click();
		await expect( popup( page ) ).toHaveCount( 0 );

		const cog = page.getByRole( 'button', { name: 'Quick settings' } );
		await cog.click();
		await expect( popup( page ) ).toBeVisible();
		await expect( cog ).toHaveAttribute( 'aria-pressed', 'true' );

		await popup( page ).getByRole( 'tab', { name: 'Advanced' } ).focus();
		await page.keyboard.press( 'Escape' );
		await expect( popup( page ) ).toHaveCount( 0 );
	} );

	test( 'takes over from the default sidebar and gives it back', async ( {
		page,
	} ) => {
		// WordPress opens the settings sidebar by default.
		await setSidebar( page, true );
		const heading = await insertBlock( page, 'mighty-press/heading', {
			content: 'Mine',
		} );
		await expect( popup( page ) ).toBeVisible();
		await expect.poll( () => activeSidebar( page ) ).toBeNull();

		// A block without a pop-up gets the sidebar back.
		await insertBlock( page, 'core/paragraph', { content: 'Core' } );
		await expect
			.poll( () => activeSidebar( page ) )
			.toBe( 'edit-post/block' );
		await expect( popup( page ) ).toHaveCount( 0 );

		await selectBlock( page, heading );
		await expect( popup( page ) ).toBeVisible();
		await expect.poll( () => activeSidebar( page ) ).toBeNull();

		// So does clicking away from all blocks.
		await selectBlock( page, null );
		await expect
			.poll( () => activeSidebar( page ) )
			.toBe( 'edit-post/block' );
	} );

	test( 'the sidebar and the pop-up take turns', async ( { page } ) => {
		await insertBlock( page, 'mighty-press/heading', { content: 'Hi' } );
		await expect( popup( page ) ).toBeVisible();

		await popup( page )
			.getByRole( 'button', { name: 'Open in sidebar' } )
			.click();
		await expect( popup( page ) ).toHaveCount( 0 );
		await expect(
			page.locator(
				'.interface-complementary-area .mighty-press-inspector-tabs'
			)
		).toBeVisible();

		// Selecting another block while the sidebar is open doesn't pop up.
		const other = await insertBlock( page, 'mighty-press/text', {
			content: 'Other',
		} );
		await selectBlock( page, other );
		await expect( popup( page ) ).toHaveCount( 0 );

		// The cog switches back: sidebar closes, pop-up opens.
		await page.getByRole( 'button', { name: 'Quick settings' } ).click();
		await expect( popup( page ) ).toBeVisible();
		expect( await activeSidebar( page ) ).toBeNull();

		// Closing the sidebar hands back to the pop-up for the next block.
		await popup( page )
			.getByRole( 'button', { name: 'Open in sidebar' } )
			.click();
		await setSidebar( page, false );
		await selectBlock( page, null );
		await selectBlock( page, other );
		await expect( popup( page ) ).toBeVisible();
	} );

	test( 'auto-open can be turned off', async ( { page } ) => {
		const first = await insertBlock( page, 'mighty-press/heading', {
			content: 'One',
		} );
		await expect( popup( page ) ).toBeVisible();
		const pinButton = popup( page ).locator(
			'.mighty-press-quick-settings__header button[aria-pressed]'
		);
		await expect( pinButton ).toHaveAttribute( 'aria-pressed', 'true' );
		await pinButton.click();

		const second = await insertBlock( page, 'mighty-press/text', {
			content: 'Two',
		} );
		await selectBlock( page, second );
		await expect( popup( page ) ).toHaveCount( 0 );
		await selectBlock( page, first );
		await expect( popup( page ) ).toHaveCount( 0 );

		// Still available from the toolbar.
		await page.getByRole( 'button', { name: 'Quick settings' } ).click();
		await expect( popup( page ) ).toBeVisible();
	} );

	test( 'anchors to the content box, switches sides and can be dragged', async ( {
		page,
	} ) => {
		const box = ( locator ) => locator.boundingBox();
		const frameOffset = async () =>
			box( page.locator( 'iframe[name="editor-canvas"]' ) );
		const id = await insertBlock( page, 'mighty-press/section', {
			width: 'full',
		} );
		await page.evaluate(
			( parent ) =>
				window.wp.data.dispatch( 'core/block-editor' ).insertBlocks(
					window.wp.blocks.createBlock( 'mighty-press/heading', {
						content: 'Full width',
					} ),
					0,
					parent
				),
			id
		);
		await selectBlock( page, id );
		const panel = popup( page ).locator( '.components-popover__content' );
		await expect( panel ).toBeVisible();

		// Fully on screen, next to the inner content (shift may nudge it a
		// few pixels to fit), not past the band's edge.
		const viewport = page.viewportSize();
		const placed = await box( panel );
		expect( placed.x + placed.width ).toBeLessThanOrEqual( viewport.width );
		const frame = await frameOffset();
		const inner = await box(
			editorFrame( page )
				.locator( '.mighty-press-section__inner' )
				.first()
		);
		expect( placed.x ).toBeGreaterThanOrEqual(
			frame.x + inner.x + inner.width - 8
		);

		// Left side, remembered per user.
		await popup( page )
			.getByRole( 'button', { name: 'Show on the left of blocks' } )
			.click();
		await expect
			.poll( async () => ( await box( panel ) ).x )
			.toBeLessThan( frame.x + inner.x );
		expect(
			await page.evaluate( () =>
				window.wp.data
					.select( 'core/preferences' )
					.get( 'mighty-press', 'quickSettingsSide' )
			)
		).toBe( 'left' );

		// Drag by the header; double-click puts it back.
		const before = await box( panel );
		const header = popup( page ).locator(
			'.mighty-press-quick-settings__title'
		);
		const start = await box( header );
		await page.mouse.move( start.x + 5, start.y + 5 );
		await page.mouse.down();
		await page.mouse.move( start.x + 65, start.y + 45, { steps: 5 } );
		await page.mouse.up();
		const moved = await box( panel );
		expect( Math.round( moved.x - before.x ) ).toBe( 60 );
		expect( Math.round( moved.y - before.y ) ).toBe( 40 );
		await header.dblclick();
		await expect
			.poll( async () => Math.round( ( await box( panel ) ).x ) )
			.toBe( Math.round( before.x ) );

		await popup( page )
			.getByRole( 'button', { name: 'Show on the right of blocks' } )
			.click();
		expect(
			await page.evaluate( () =>
				window.wp.data
					.select( 'core/preferences' )
					.get( 'mighty-press', 'quickSettingsSide' )
			)
		).toBe( 'right' );
	} );
} );
