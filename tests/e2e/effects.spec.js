const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, publish } = require( './helpers' );

const TITLE = 'MightyPress e2e effects';
const SETTINGS = '/wp-admin/options-general.php?page=mighty-press';

async function setAnimations( page, on ) {
	await page.goto( SETTINGS );
	await page
		.getByRole( 'checkbox', { name: 'Allow animations' } )
		.setChecked( on );
	await page.getByRole( 'button', { name: 'Save settings' } ).click();
	await page.waitForURL( /mighty-press-notice=settings/ );
}

test.describe.serial( 'effects: backgrounds, dividers, layers, motion', () => {
	let link;

	test( 'editor and front end', async ( { page } ) => {
		const errors = [];
		await newPost( page, errors );
		await page.evaluate( () => {
			const { createBlock } = window.wp.blocks;
			const text = ( content, motion ) =>
				createBlock( 'mighty-press/text', { content, motion } );
			window.wp.data.dispatch( 'core/block-editor' ).insertBlocks( [
				createBlock(
					'mighty-press/section',
					{
						uniqueId: 'e2e-fx-section',
						dividers: { bottom: { shape: 'wave', flip: true } },
						effect: { layer: 'particles', animate: true },
					},
					[ text( 'Section with effects' ) ]
				),
				createBlock(
					'mighty-press/row',
					{
						uniqueId: 'e2e-fx-row',
						columns: 1,
						background: {
							gradient: { token: 'gradient.brand' },
							overlayColor: { token: 'color.black' },
							texture: 'dots',
						},
					},
					[
						createBlock( 'mighty-press/column', {}, [
							text( 'Row with a background' ),
						] ),
					]
				),
				createBlock( 'mighty-press/spacer', {
					height: { desktop: { custom: '150vh' } },
				} ),
				text( 'I fade up', {
					entrance: 'fade-up',
					delay: 100,
					hover: 'lift',
				} ),
			] );
		} );
		const frame = editorFrame( page );
		await expect(
			frame.locator( '.mighty-press-section__divider.is-bottom' )
		).toBeVisible();
		await expect(
			frame.locator( '.mighty-press-section__effect.is-particles' )
		).toBeAttached();
		await expect(
			frame.locator( '.mighty-press-block-e2e-fx-row' )
		).toHaveClass( /has-overlay/ );

		link = await publish( page, TITLE );
		await page.goto( link );

		// Section: divider and animated effect layer.
		const section = page.locator( '.mighty-press-block-e2e-fx-section' );
		await expect(
			section.locator(
				'.mighty-press-section__divider.is-bottom.is-flipped svg path'
			)
		).toBeAttached();
		const effect = section.locator(
			'.mighty-press-section__effect.is-particles.is-animated'
		);
		await expect( effect ).toHaveAttribute( 'aria-hidden', 'true' );
		expect(
			await effect.evaluate(
				( el ) =>
					window.getComputedStyle( el, '::before' ).animationName
			)
		).toBe( 'mighty-press-effect-rise' );

		// Row: gradient, overlay and texture layers.
		const row = page.locator( '.mighty-press-block-e2e-fx-row' );
		await expect( row ).toHaveClass( /has-overlay/ );
		await expect( row ).toHaveClass( /has-texture-dots/ );
		const layers = await row.evaluate( ( el ) => ( {
			image: window.getComputedStyle( el ).backgroundImage,
			overlay: window.getComputedStyle( el, '::before' ).content,
		} ) );
		expect( layers.image ).toContain( 'linear-gradient' );
		expect( layers.overlay ).toBe( '""' );

		// Entrance: hidden until scrolled to, then shown; hover class present.
		const fade = page.locator( '.has-entrance-fade-up' );
		await expect( fade ).toHaveClass( /has-hover-lift/ );
		await expect( fade ).not.toHaveClass( /is-visible/ );
		expect(
			await fade.evaluate(
				( el ) => window.getComputedStyle( el ).opacity
			)
		).toBe( '0' );
		await fade.scrollIntoViewIfNeeded();
		await expect( fade ).toHaveClass( /is-visible/ );
		await expect
			.poll( () =>
				fade.evaluate( ( el ) => window.getComputedStyle( el ).opacity )
			)
			.toBe( '1' );
		expect( errors ).toEqual( [] );
	} );

	test( 'reduced motion and no JavaScript show everything', async ( {
		browser,
	} ) => {
		for ( const options of [
			{ reducedMotion: 'reduce' },
			{ javaScriptEnabled: false },
		] ) {
			const context = await browser.newContext( options );
			const page = await context.newPage();
			await page.goto( link );
			const fade = page.locator( '.has-entrance-fade-up' );
			expect(
				await fade.evaluate(
					( el ) => window.getComputedStyle( el ).opacity
				)
			).toBe( '1' );
			if ( options.reducedMotion ) {
				expect(
					await page
						.locator( '.mighty-press-section__effect' )
						.evaluate(
							( el ) =>
								window.getComputedStyle( el, '::before' )
									.animationName
						)
				).toBe( 'none' );
			}
			await context.close();
		}
	} );

	test( 'the site can turn animations off', async ( { page } ) => {
		await setAnimations( page, false );
		try {
			await page.goto( link );
			await expect( page.locator( '.has-entrance' ) ).toHaveCount( 0 );
			await expect( page.locator( '[class*="has-hover-"]' ) ).toHaveCount(
				0
			);
			await expect(
				page.locator( '.mighty-press-section__effect' )
			).not.toHaveClass( /is-animated/ );
			await expect(
				page.locator( 'script[src*="motion.js"]' )
			).toHaveCount( 0 );
		} finally {
			await setAnimations( page, true );
		}
	} );
} );
