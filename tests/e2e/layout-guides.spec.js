const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame } = require( './helpers' );

const setGuides = ( page, value ) =>
	page.evaluate(
		( v ) =>
			window.wp.data
				.dispatch( 'core/preferences' )
				.set( 'mighty-press', 'layoutGuides', v ),
		value
	);

const outlineStyle = ( locator ) =>
	locator.evaluate(
		( el ) =>
			el.ownerDocument.defaultView.getComputedStyle( el ).outlineStyle
	);

test.describe( 'layout guides', () => {
	let errors;

	test.beforeEach( async ( { page } ) => {
		errors = [];
		await newPost( page, errors );
		await setGuides( page, true );
		await page.evaluate( () => {
			const { createBlock: b } = window.wp.blocks;
			window.wp.data
				.dispatch( 'core/block-editor' )
				.resetBlocks( [
					b( 'mighty-press/section', {}, [
						b( 'mighty-press/row', {}, [
							b( 'mighty-press/column', {}, [
								b( 'mighty-press/heading', { content: 'One' } ),
							] ),
							b( 'mighty-press/column' ),
						] ),
					] ),
				] );
			window.wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock();
		} );
	} );

	test.afterEach( async ( { page } ) => {
		await setGuides( page, true );
		expect( errors, 'console errors' ).toEqual( [] );
	} );

	test( 'outline sections, rows, columns and content blocks', async ( {
		page,
	} ) => {
		const frame = editorFrame( page );
		const section = frame.locator( '.mighty-press-section' );
		await expect( section ).toHaveClass( /has-mighty-press-guides/ );
		expect( await outlineStyle( section ) ).toBe( 'dashed' );
		expect(
			await outlineStyle(
				section.locator( '.mighty-press-section__inner' )
			)
		).toBe( 'dashed' );
		expect(
			await outlineStyle( frame.locator( '.mighty-press-row' ) )
		).toBe( 'dashed' );
		expect(
			await outlineStyle(
				frame.locator( '.mighty-press-column' ).first()
			)
		).toBe( 'dashed' );
		expect(
			await outlineStyle( frame.locator( '.mighty-press-heading' ) )
		).toBe( 'dotted' );
	} );

	test( 'the Options menu turns them off and on', async ( { page } ) => {
		const section = editorFrame( page ).locator( '.mighty-press-section' );
		// WordPress 7.2+ lists plugin items under View › Panels; earlier
		// versions list them at the top of the Options menu.
		const openItem = async () => {
			await page
				.getByRole( 'button', { name: 'Options', exact: true } )
				.click();
			const panels = page.getByRole( 'menuitem', {
				name: 'Panels',
				exact: true,
			} );
			if ( await panels.count() ) {
				await panels.hover();
			}
			const item = page.getByRole( 'menuitemcheckbox', {
				name: /Layout guides/,
			} );
			await expect( item ).toBeVisible();
			return item;
		};
		// Clicking Options again closes the menu and any open submenu.
		const closeMenus = async () => {
			const options = page.getByRole( 'button', {
				name: 'Options',
				exact: true,
			} );
			if (
				( await options.getAttribute( 'aria-expanded' ) ) === 'true'
			) {
				await options.click();
			}
			await expect( options ).toHaveAttribute( 'aria-expanded', 'false' );
		};
		const toggle = async () => {
			await ( await openItem() ).click();
			await closeMenus();
		};

		const item = await openItem();
		await expect( item ).toHaveAttribute( 'aria-checked', 'true' );
		// One check mark: ours or the menu's own, never both.
		expect( await item.locator( 'svg' ).count() ).toBeLessThanOrEqual( 1 );
		await closeMenus();

		await toggle();
		await expect( section ).not.toHaveClass( /has-mighty-press-guides/ );
		expect( await outlineStyle( section ) ).toBe( 'none' );

		await toggle();
		await expect( section ).toHaveClass( /has-mighty-press-guides/ );
	} );

	test( 'hovering a box shades its padding and gaps and labels it', async ( {
		page,
	} ) => {
		const frame = editorFrame( page );
		const overlay = frame.locator( '#mighty-press-guide-overlay' );
		// The gap between columns is covered by the editor's in-between
		// inserter, so hover the row element itself.
		await frame
			.locator( '.mighty-press-row' )
			.dispatchEvent( 'mouseover', { bubbles: true } );
		await expect( overlay ).toHaveCount( 1 );
		await expect(
			overlay.locator( '.mighty-press-guide-overlay__label' )
		).toHaveText( /^Row \d+ × \d+$/ );
		await expect(
			overlay.locator( '.mighty-press-guide-overlay__gap' )
		).toHaveCount( 1 );
		// The gap sits between the two columns.
		const [ gap, first, second ] = await Promise.all( [
			overlay.locator( '.mighty-press-guide-overlay__gap' ).boundingBox(),
			frame.locator( '.mighty-press-column' ).nth( 0 ).boundingBox(),
			frame.locator( '.mighty-press-column' ).nth( 1 ).boundingBox(),
		] );
		expect( Math.round( gap.x ) ).toBe(
			Math.round( first.x + first.width )
		);
		expect( Math.round( gap.x + gap.width ) ).toBe(
			Math.round( second.x )
		);

		// The section's padding bands.
		await frame
			.locator( '.mighty-press-section' )
			.hover( { position: { x: 3, y: 3 } } );
		await expect(
			overlay.locator( '.mighty-press-guide-overlay__label' )
		).toHaveText( /^Section / );
		expect(
			await overlay
				.locator( '.mighty-press-guide-overlay__padding' )
				.count()
		).toBeGreaterThan( 0 );

		// Off with the guides.
		await setGuides( page, false );
		await expect( overlay ).toHaveCount( 0 );
	} );
} );
