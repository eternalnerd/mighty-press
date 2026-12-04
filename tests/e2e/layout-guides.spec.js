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
		const toggle = async () => {
			await page
				.getByRole( 'button', { name: 'Options', exact: true } )
				.click();
			await page
				.getByRole( 'menuitemcheckbox', { name: /Layout guides/ } )
				.click();
			await page.keyboard.press( 'Escape' );
		};

		await page
			.getByRole( 'button', { name: 'Options', exact: true } )
			.click();
		await expect(
			page.getByRole( 'menuitemcheckbox', { name: /Layout guides/ } )
		).toHaveAttribute( 'aria-checked', 'true' );
		await page.keyboard.press( 'Escape' );

		await toggle();
		await expect( section ).not.toHaveClass( /has-mighty-press-guides/ );
		expect( await outlineStyle( section ) ).toBe( 'none' );

		await toggle();
		await expect( section ).toHaveClass( /has-mighty-press-guides/ );
	} );
} );
