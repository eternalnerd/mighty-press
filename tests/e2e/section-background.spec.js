const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

const IMAGE = '/wp-includes/images/w-logo-blue.png';

test.describe( 'section background', () => {
	let errors;

	test.beforeEach( async ( { page } ) => {
		errors = [];
		await newPost( page, errors );
	} );

	test.afterEach( () => {
		expect( errors, 'console errors' ).toEqual( [] );
	} );

	test( 'texture and fixed image, full bleed on the front end', async ( {
		page,
	} ) => {
		const id = await insertBlock( page, 'mighty-press/section', {
			colors: { background: { token: 'color.primary' } },
			background: { image: { url: IMAGE } },
		} );
		await page.evaluate(
			( parent ) =>
				window.wp.data.dispatch( 'core/block-editor' ).insertBlocks(
					window.wp.blocks.createBlock( 'mighty-press/heading', {
						content: 'Textured',
					} ),
					0,
					parent
				),
			id
		);
		await page.evaluate(
			( clientId ) =>
				window.wp.data
					.dispatch( 'core/block-editor' )
					.selectBlock( clientId ),
			id
		);

		// Pick a texture and turn on the fixed image from the pop-up.
		const popup = page.locator( '.mighty-press-quick-settings' );
		await expect( popup ).toBeVisible();
		await popup.getByRole( 'tab', { name: 'Style' } ).click();
		await popup
			.getByRole( 'button', { name: 'Background', exact: true } )
			.click();
		await popup
			.getByRole( 'combobox', { name: 'Texture', exact: true } )
			.selectOption( 'dots' );
		await popup
			.getByRole( 'checkbox', { name: 'Fixed while scrolling' } )
			.check();
		const { background } = await blockAttributes( page, id );
		expect( background.texture ).toBe( 'dots' );
		expect( background.fixed ).toBe( true );

		const section = editorFrame( page ).locator( '.mighty-press-section' );
		await expect( section ).toHaveClass( /has-texture-dots/ );
		await expect( section ).toHaveClass( /has-fixed-background/ );
		const mask = await section.evaluate(
			( el ) =>
				el.ownerDocument.defaultView.getComputedStyle( el, '::after' )
					.maskImage
		);
		expect( mask ).toContain( 'radial-gradient' );

		const link = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'MightyPress e2e section background',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).getPermalink();
		} );
		await page.goto( link );
		const front = page.locator( '.mighty-press-section' );
		await expect( front ).toHaveClass( /has-texture has-texture-dots/ );
		const result = await front.evaluate( ( el ) => {
			const style = window.getComputedStyle( el );
			return {
				attachment: style.backgroundAttachment,
				mask: window.getComputedStyle( el, '::after' ).maskImage,
				opacity: window.getComputedStyle( el, '::after' ).opacity,
				left: el.getBoundingClientRect().left,
				width: el.getBoundingClientRect().width,
				viewport: document.documentElement.clientWidth,
			};
		} );
		expect( result.attachment ).toBe( 'scroll, fixed' );
		expect( result.mask ).toContain( 'radial-gradient' );
		expect( result.opacity ).toBe( '0.15' );
		// Full bleed: edge to edge of the viewport.
		expect( result.left ).toBe( 0 );
		expect( result.width ).toBe( result.viewport );
	} );

	test( 'texture settings write instance CSS; no class without an image', async ( {
		page,
	} ) => {
		const id = await insertBlock( page, 'mighty-press/section', {
			background: {
				texture: 'grain',
				textureColor: { token: 'color.white' },
				textureOpacity: 0.3,
				textureScale: 60,
				fixed: true,
			},
		} );
		const section = editorFrame( page ).locator( '.mighty-press-section' );
		await expect( section ).toHaveClass( /has-texture-grain/ );
		// Fixed needs an image.
		await expect( section ).not.toHaveClass( /has-fixed-background/ );
		await expect
			.poll( async () => ( await blockAttributes( page, id ) ).uniqueId )
			.toBeTruthy();
		const after = await section.evaluate( ( el ) => {
			const style = el.ownerDocument.defaultView.getComputedStyle(
				el,
				'::after'
			);
			return {
				opacity: style.opacity,
				size: style.maskSize,
				mask: style.maskImage,
			};
		} );
		expect( after.opacity ).toBe( '0.3' );
		expect( after.size ).toBe( '60px 60px' );
		expect( after.mask ).toContain( 'svg' );
	} );

	test( 'gradient: token swatch, custom editor, layered over the image', async ( {
		page,
	} ) => {
		const id = await insertBlock( page, 'mighty-press/section', {
			background: { image: { url: IMAGE }, size: 'contain' },
		} );
		const popup = page.locator( '.mighty-press-quick-settings' );
		await expect( popup ).toBeVisible();
		await popup.getByRole( 'tab', { name: 'Style' } ).click();
		await popup
			.getByRole( 'button', { name: 'Background', exact: true } )
			.click();
		await popup
			.getByRole( 'button', { name: 'brand', exact: true } )
			.click();
		expect(
			( await blockAttributes( page, id ) ).background.gradient
		).toEqual( { token: 'gradient.brand' } );

		const section = editorFrame( page ).locator( '.mighty-press-section' );
		const layers = ( locator ) =>
			locator.evaluate( ( el ) => {
				const style =
					el.ownerDocument.defaultView.getComputedStyle( el );
				return {
					image: style.backgroundImage,
					size: style.backgroundSize,
				};
			} );
		await expect
			.poll( async () => ( await layers( section ) ).image )
			.toMatch( /^linear-gradient\(.*\), url\(.*w-logo-blue\.png"?\)$/ );
		// The gradient always covers the section; size only affects the image.
		expect( ( await layers( section ) ).size ).toBe( '100% 100%, contain' );

		// The custom swatch opens WordPress's gradient editor.
		await popup.getByRole( 'button', { name: 'Custom gradient' } ).click();
		const editor = page.locator( '.mighty-press-gradient-picker__popover' );
		await expect( editor ).toBeVisible();
		const angle = editor.getByRole( 'spinbutton', { name: 'Angle' } );
		await angle.fill( '45' );
		await angle.press( 'Enter' );
		await expect
			.poll(
				async () =>
					( await blockAttributes( page, id ) ).background.gradient
						?.custom
			)
			.toMatch( /^linear-gradient\(45deg,/ );
		await page.keyboard.press( 'Escape' );

		const link = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'MightyPress e2e section gradient',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).getPermalink();
		} );
		await page.goto( link );
		const front = await layers( page.locator( '.mighty-press-section' ) );
		expect( front.image ).toMatch( /gradient\(.*\), url\(/ );
		expect( front.size ).toBe( '100% 100%, contain' );
	} );
} );
