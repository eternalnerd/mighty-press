const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, publish } = require( './helpers' );

test( 'tabs, accordion, progress and testimonial', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	await page.evaluate( () => {
		const { createBlock } = window.wp.blocks;
		const text = ( content ) =>
			createBlock( 'mighty-press/text', { content } );
		const insert = ( block ) =>
			window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( block );
		insert(
			createBlock( 'mighty-press/tabs', {}, [
				createBlock( 'mighty-press/tab', { title: 'Morning' }, [
					text( 'Breakfast show' ),
				] ),
				createBlock( 'mighty-press/tab', { title: 'Evening' }, [
					text( 'Late show' ),
				] ),
				createBlock( 'mighty-press/tab', { title: 'Night' }, [
					text( 'Overnight mix' ),
				] ),
			] )
		);
		insert(
			createBlock(
				'mighty-press/accordion',
				{ single: true, faqSchema: true, iconStyle: 'plus' },
				[
					createBlock(
						'mighty-press/accordion-item',
						{ title: 'How do I listen?' },
						[ text( 'Press play.' ) ]
					),
					createBlock(
						'mighty-press/accordion-item',
						{ title: 'Is it free?' },
						[ text( 'Yes.' ) ]
					),
				]
			)
		);
		insert(
			createBlock( 'mighty-press/progress', {
				label: 'Fundraiser',
				value: 750,
				max: 1000,
				format: 'value',
				prefix: '$',
			} )
		);
		insert(
			createBlock( 'mighty-press/testimonial', {
				quote: 'Best station in town.',
				name: 'Sam',
				role: 'Listener',
				rating: 4,
			} )
		);
	} );

	// Editor: the first tab's panel shows, the others are hidden.
	const frame = editorFrame( page );
	await expect( frame.getByText( 'Breakfast show' ) ).toBeVisible();
	await expect( frame.getByText( 'Late show' ) ).toBeHidden();
	await frame.getByRole( 'tab' ).nth( 1 ).click();
	await expect( frame.getByText( 'Late show' ) ).toBeVisible();

	await page.goto(
		await publish( page, 'MightyPress e2e interactive blocks' )
	);

	// Tabs: click, arrow keys, End.
	const tabs = page.getByRole( 'tab' );
	await expect( tabs ).toHaveText( [ 'Morning', 'Evening', 'Night' ] );
	await expect( page.getByText( 'Breakfast show' ) ).toBeVisible();
	await expect( page.getByText( 'Late show' ) ).toBeHidden();
	await tabs.nth( 1 ).click();
	await expect( page.getByText( 'Late show' ) ).toBeVisible();
	await page.keyboard.press( 'ArrowRight' );
	await expect( tabs.nth( 2 ) ).toBeFocused();
	await expect( tabs.nth( 2 ) ).toHaveAttribute( 'aria-selected', 'true' );
	await expect( page.getByText( 'Overnight mix' ) ).toBeVisible();
	await page.keyboard.press( 'Home' );
	await expect( page.getByText( 'Breakfast show' ) ).toBeVisible();
	await expect(
		page.getByRole( 'tabpanel', { name: 'Morning' } )
	).toBeVisible();

	// Accordion: one open at a time; FAQ data.
	const first = page.locator( 'details' ).nth( 0 );
	const second = page.locator( 'details' ).nth( 1 );
	await first.locator( 'summary' ).click();
	await expect( first ).toHaveAttribute( 'open', '' );
	await second.locator( 'summary' ).click();
	await expect( second ).toHaveAttribute( 'open', '' );
	await expect( first ).not.toHaveAttribute( 'open', '' );
	const faq = JSON.parse(
		await page
			.locator( 'script[type="application/ld+json"]' )
			.evaluateAll(
				( scripts ) =>
					scripts.find( ( s ) => s.textContent.includes( 'FAQPage' ) )
						?.textContent
			)
	);
	expect( faq.mainEntity[ 0 ] ).toMatchObject( {
		name: 'How do I listen?',
		acceptedAnswer: { text: 'Press play.' },
	} );

	// Progress.
	const bar = page.getByRole( 'progressbar', { name: 'Fundraiser' } );
	await expect( bar ).toHaveAttribute( 'aria-valuenow', '750' );
	await expect( page.locator( '.mighty-press-progress__value' ) ).toHaveText(
		'$750 / $1,000'
	);
	await expect(
		page.locator( '.mighty-press-progress__bar' )
	).toHaveAttribute( 'style', 'width:75%' );

	// Testimonial.
	await expect(
		page.getByRole( 'img', { name: 'Rated 4 out of 5' } )
	).toBeVisible();
	await expect(
		page.locator( '.mighty-press-testimonial__name' )
	).toHaveText( 'Sam' );
	expect( errors ).toEqual( [] );
} );

test( 'tabs without JavaScript show every panel', async ( { browser } ) => {
	const context = await browser.newContext( { javaScriptEnabled: false } );
	const page = await context.newPage();
	await page.goto( '/?s=MightyPress+e2e+interactive+blocks' );
	const link = await page
		.getByRole( 'link', { name: 'MightyPress e2e interactive blocks' } )
		.first()
		.getAttribute( 'href' );
	await page.goto( link );
	await expect( page.getByText( 'Breakfast show' ) ).toBeVisible();
	await expect( page.getByText( 'Overnight mix' ) ).toBeVisible();
	await expect( page.locator( '.mighty-press-tabs__list' ) ).toBeHidden();
	await context.close();
} );
