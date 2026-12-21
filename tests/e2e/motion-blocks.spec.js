const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, publish } = require( './helpers' );

const TITLE = 'MightyPress e2e motion blocks';

test( 'slider, marquee and live indicator', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	await page.evaluate( () => {
		const { createBlock } = window.wp.blocks;
		const slide = ( content ) =>
			createBlock( 'mighty-press/slide', {}, [
				createBlock( 'mighty-press/text', { content } ),
			] );
		const insert = ( block ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( block );
		insert(
			createBlock(
				'mighty-press/slider',
				{ label: 'Shows', autoplay: 5, loop: false },
				[
					slide( 'Slide one' ),
					slide( 'Slide two' ),
					slide( 'Slide three' ),
				]
			)
		);
		insert(
			createBlock( 'mighty-press/marquee', {
				items: [ 'Now playing', 'Up next', '' ],
				separator: 'star',
			} )
		);
		insert(
			createBlock( 'mighty-press/live-indicator', {
				label: 'On air',
				indicator: 'bars',
			} )
		);
	} );
	const frame = editorFrame( page );
	await expect( frame.getByText( 'Slide two' ) ).toBeAttached();
	await expect( frame.getByText( 'Up next' ) ).toBeVisible();

	await page.goto( await publish( page, TITLE ) );

	// Slider.
	const slider = page.getByRole( 'region', { name: 'Shows' } );
	await expect( slider ).toHaveClass( /is-ready/ );
	const prev = slider.getByRole( 'button', { name: 'Previous slide' } );
	const next = slider.getByRole( 'button', { name: 'Next slide' } );
	await expect( prev ).toBeDisabled();
	const dots = slider.getByRole( 'button', { name: /Go to slide/ } );
	await expect( dots ).toHaveCount( 3 );
	await expect( dots.nth( 0 ) ).toHaveAttribute( 'aria-current', 'true' );
	await next.click();
	await expect( dots.nth( 1 ) ).toHaveAttribute( 'aria-current', 'true' );
	await expect( prev ).toBeEnabled();
	await dots.nth( 2 ).click();
	await expect( dots.nth( 2 ) ).toHaveAttribute( 'aria-current', 'true' );
	await expect( next ).toBeDisabled();
	const pause = slider.getByRole( 'button', { name: 'Pause slides' } );
	await expect( pause ).toHaveAttribute( 'aria-pressed', 'false' );
	await pause.click();
	await expect( pause ).toHaveAttribute( 'aria-pressed', 'true' );

	// Marquee: two items (the empty one dropped), copy hidden from AT.
	const groups = page.locator( '.mighty-press-marquee__group' );
	await expect( groups ).toHaveCount( 2 );
	await expect( groups.nth( 1 ) ).toHaveAttribute( 'aria-hidden', 'true' );
	await expect(
		groups.nth( 0 ).locator( '.mighty-press-marquee__item' )
	).toHaveText( [ 'Now playing', 'Up next' ] );

	// Live indicator.
	const live = page.locator( '.mighty-press-live-indicator' );
	await expect( live ).toHaveText( 'On air' );
	await expect(
		live.locator( '.mighty-press-live-indicator__signal > span' )
	).toHaveCount( 4 );
	expect( errors ).toEqual( [] );
} );

test( 'reduced motion: no autoplay, marquee still', async ( { browser } ) => {
	const context = await browser.newContext( { reducedMotion: 'reduce' } );
	const page = await context.newPage();
	await page.goto( '/?s=' + encodeURIComponent( TITLE ) );
	await page.goto(
		await page
			.getByRole( 'link', { name: TITLE } )
			.first()
			.getAttribute( 'href' )
	);
	await expect(
		page.getByRole( 'button', { name: 'Pause slides' } )
	).toHaveAttribute( 'aria-pressed', 'true' );
	const animation = await page
		.locator( '.mighty-press-marquee__track' )
		.evaluate( ( el ) => window.getComputedStyle( el ).animationName );
	expect( animation ).toBe( 'none' );
	await expect(
		page.locator( '.mighty-press-marquee__group' ).nth( 1 )
	).toBeHidden();
	await context.close();
} );

test( 'slider in the editor: jump to a slide, follow the selection, show all', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );
	const ids = await page.evaluate( () => {
		const { createBlock } = window.wp.blocks;
		const slide = ( content ) =>
			createBlock( 'mighty-press/slide', {}, [
				createBlock( 'mighty-press/text', { content } ),
			] );
		const slider = createBlock(
			'mighty-press/slider',
			{ label: 'Shows', arrows: true },
			[ slide( 'First' ), slide( 'Second' ), slide( 'Third' ) ]
		);
		window.wp.data.dispatch( 'core/block-editor' ).insertBlocks( slider );
		window.wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock();
		return slider.innerBlocks.map( ( s ) => s.innerBlocks[ 0 ].clientId );
	} );
	const canvas = editorFrame( page );
	const slider = canvas.locator( '.mighty-press-slider' );
	const track = slider.locator( '.mighty-press-slider__track' );
	const text = ( t ) => track.getByText( t, { exact: true } );

	await expect( text( 'First' ) ).toBeInViewport();
	await expect( text( 'Third' ) ).not.toBeInViewport();
	const page3 = slider.getByRole( 'button', { name: 'Show slide 3' } );
	await page3.click();
	await expect( page3 ).toHaveAttribute( 'aria-pressed', 'true' );
	await expect( text( 'Third' ) ).toBeInViewport();
	await expect( text( 'First' ) ).not.toBeInViewport();

	// Arrows work in the editor.
	await slider.getByRole( 'button', { name: 'Previous slide' } ).click();
	await expect( text( 'Second' ) ).toBeInViewport();
	await expect(
		slider.getByRole( 'button', { name: 'Show slide 2' } )
	).toHaveAttribute( 'aria-pressed', 'true' );

	// Selecting a block on a hidden slide (as from List View) scrolls to it.
	await page.evaluate(
		( id ) =>
			window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id ),
		ids[ 0 ]
	);
	await expect( text( 'First' ) ).toBeInViewport();

	// Show all: every slide visible at once; nothing is saved.
	await page.evaluate( () =>
		window.wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock()
	);
	await slider.getByRole( 'button', { name: 'Show all slides' } ).click();
	for ( const t of [ 'First', 'Second', 'Third' ] ) {
		await expect( text( t ) ).toBeInViewport();
	}
	await expect(
		slider.getByRole( 'button', { name: /Show slide/ } )
	).toHaveCount( 0 );
	const attrs = await page.evaluate(
		() =>
			window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
				.attributes
	);
	expect( JSON.stringify( attrs ) ).not.toContain( 'showAll' );
	await slider.getByRole( 'button', { name: 'Show one at a time' } ).click();
	await expect( text( 'Second' ) ).not.toBeInViewport();
	expect( errors ).toEqual( [] );
} );
