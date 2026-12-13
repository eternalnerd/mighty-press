const { test, expect } = require( '@playwright/test' );
const { newPost, publish } = require( './helpers' );

test( 'patterns insert cleanly; sticky header, brand and toggle', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );
	const result = await page.evaluate( async () => {
		const { select, dispatch, resolveSelect } = window.wp.data;
		const patterns = (
			await resolveSelect( 'core' ).getBlockPatterns()
		).filter( ( p ) => p.name.startsWith( 'mighty-press/' ) );
		const invalid = [];
		const walk = ( blocks, pattern ) =>
			blocks.forEach( ( block ) => {
				if ( ! block.isValid ) {
					invalid.push( `${ pattern }: ${ block.name }` );
				}
				walk( block.innerBlocks, pattern );
			} );
		// The header first, so it sits at the top of the page.
		const rank = ( p ) => ( p.name === 'mighty-press/header' ? 0 : 1 );
		patterns.sort( ( a, b ) => rank( a ) - rank( b ) );
		for ( const pattern of patterns ) {
			const blocks = window.wp.blocks.parse( pattern.content );
			walk( blocks, pattern.name );
			dispatch( 'core/block-editor' ).insertBlocks( blocks );
		}
		return {
			names: patterns.map( ( p ) => p.name ).sort(),
			invalid,
			count: select( 'core/block-editor' ).getBlockCount(),
		};
	} );
	expect( result.names ).toEqual( [
		'mighty-press/cta-band',
		'mighty-press/faq',
		'mighty-press/feature-grid',
		'mighty-press/header',
		'mighty-press/hero',
		'mighty-press/testimonials',
	] );
	expect( result.invalid ).toEqual( [] );

	await page.goto( await publish( page, 'MightyPress e2e site parts' ) );

	// Brand: site title linked home.
	const title = await page.evaluate( () => document.title );
	const brand = page.locator( '.mighty-press-brand__link' );
	await expect( brand ).toHaveAttribute( 'rel', 'home' );
	expect( title ).toContain(
		await page.locator( '.mighty-press-brand__title' ).textContent()
	);

	// Sticky header: sticky on desktop, is-stuck after scrolling.
	const header = page.locator( 'header.mighty-press-section' );
	await expect( header ).toHaveClass( /is-sticky/ );
	expect(
		await header.evaluate(
			( el ) => window.getComputedStyle( el ).position
		)
	).toBe( 'sticky' );
	await expect( header ).not.toHaveClass( /is-stuck/ );
	await page.mouse.wheel( 0, 800 );
	await expect( header ).toHaveClass( /is-stuck/ );
	const box = await header.boundingBox();
	expect( Math.round( box.y ) ).toBeLessThanOrEqual( 40 );

	// Patterns rendered: hero heading, FAQ data, slider.
	await expect(
		page.getByRole( 'heading', {
			level: 1,
			name: 'A big promise in a few words',
		} )
	).toBeVisible();
	await expect(
		page.getByRole( 'region', { name: 'Testimonials' } )
	).toBeAttached();

	// Toggle: present only when the site has a dark mode.
	const hasDark = await page.evaluate(
		() =>
			!! window.mightyPressScheme &&
			document.querySelector( '[data-mighty-press-scheme-toggle]' )
	);
	if ( hasDark ) {
		const toggle = page.locator( '[data-mighty-press-scheme-toggle]' );
		const before = await toggle.getAttribute( 'aria-pressed' );
		await toggle.click();
		await expect( toggle ).not.toHaveAttribute( 'aria-pressed', before );
	}
	expect( errors ).toEqual( [] );
} );
