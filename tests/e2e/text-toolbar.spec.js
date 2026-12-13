const { test, expect } = require( '@playwright/test' );
const {
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
} = require( './helpers' );

const toolbar = ( page ) => page.locator( '.mighty-press-text-toolbar' );
const textColors = ( page ) =>
	toolbar( page ).locator( '.mighty-press-text-toolbar__colors' ).first();
const highlights = ( page ) =>
	toolbar( page ).locator( '.mighty-press-text-toolbar__colors' ).nth( 1 );

/**
 * Put the caret after `offset` characters of the block's text and select the
 * next `length` characters.
 *
 * @param {import('@playwright/test').Page} page     Page.
 * @param {string}                          selector Block selector in the canvas.
 * @param {number}                          offset   Characters to skip.
 * @param {number}                          length   Characters to select.
 */
async function selectText( page, selector, offset, length ) {
	await editorFrame( page ).locator( selector ).click();
	await page.keyboard.press( 'Home' );
	for ( let i = 0; i < offset; i++ ) {
		await page.keyboard.press( 'ArrowRight' );
	}
	for ( let i = 0; i < length; i++ ) {
		await page.keyboard.press( 'Shift+ArrowRight' );
	}
}

test.describe( 'text selection toolbar', () => {
	let errors;

	test.beforeEach( async ( { page } ) => {
		errors = [];
		await newPost( page, errors );
	} );

	test.afterEach( () => {
		expect( errors, 'console errors' ).toEqual( [] );
	} );

	test( 'colors and formats only the selected words, also on the front end', async ( {
		page,
	} ) => {
		const id = await insertBlock( page, 'mighty-press/heading', {
			content: 'Build faster with color',
		} );
		await editorFrame( page ).locator( '.mighty-press-heading' ).click();
		await expect( toolbar( page ) ).toHaveCount( 0 );

		await selectText( page, '.mighty-press-heading', 6, 6 );
		await expect( toolbar( page ) ).toBeVisible();
		await textColors( page )
			.getByRole( 'button', { name: 'accent' } )
			.click();
		await toolbar( page )
			.getByRole( 'button', { name: 'Underline' } )
			.click();
		await toolbar( page ).getByRole( 'button', { name: 'Italic' } ).click();

		const content = ( await blockAttributes( page, id ) ).content;
		expect( content ).toMatch(
			/^Build <span[^>]*>.*faster.*<\/span> with color$/
		);
		expect( content ).toContain(
			'color: var(--mighty-press-color-accent);'
		);
		expect( content ).toContain( 'data-color="accent"' );
		expect( content ).toContain( 'text-decoration: underline;' );
		expect( content ).toContain( '<em>faster</em>' );

		// The picked swatch shows as current.
		await expect(
			textColors( page ).getByRole( 'button', { name: 'accent' } )
		).toHaveAttribute( 'aria-pressed', 'true' );

		const link = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'MightyPress e2e text toolbar',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).getPermalink();
		} );
		await page.goto( link );
		const word = page.locator(
			'.mighty-press-heading .mighty-press-color'
		);
		await expect( word ).toHaveText( 'faster' );
		const [ color, accent, decoration ] = await word.evaluate( ( el ) => {
			const probe = document.createElement( 'span' );
			probe.style.color = 'var(--mighty-press-color-accent)';
			document.body.append( probe );
			const result = [
				window.getComputedStyle( el ).color,
				window.getComputedStyle( probe ).color,
				window.getComputedStyle( el.firstElementChild )
					.textDecorationLine,
			];
			probe.remove();
			return result;
		} );
		expect( color ).toBe( accent );
		expect( decoration ).toBe( 'underline' );
	} );

	test( 'makes only the selected words extra large', async ( { page } ) => {
		const id = await insertBlock( page, 'mighty-press/heading', {
			content: 'Go BIG today',
		} );
		await selectText( page, '.mighty-press-heading', 3, 3 );
		const slider = toolbar( page )
			.locator( '.mighty-press-text-toolbar__sizes' )
			.getByRole( 'slider' );
		await slider.focus();
		await slider.press( 'End' );
		const content = ( await blockAttributes( page, id ) ).content;
		expect( content ).toContain( 'data-size="9xl"' );
		expect( content ).toContain(
			'font-size: var(--mighty-press-size-text-9xl);'
		);
		expect( content ).toMatch( /^Go <span[^>]*>BIG<\/span> today$/ );

		const [ big, rest ] = await editorFrame( page )
			.locator( '.mighty-press-heading' )
			.evaluate( ( el ) => {
				const view = el.ownerDocument.defaultView;
				return [
					parseFloat(
						view.getComputedStyle(
							el.querySelector( '.mighty-press-size' )
						).fontSize
					),
					parseFloat( view.getComputedStyle( el ).fontSize ),
				];
			} );
		expect( big ).toBeGreaterThan( rest * 2 );
	} );

	test( 'custom color, clear, and only in MightyPress blocks', async ( {
		page,
	} ) => {
		const id = await insertBlock( page, 'mighty-press/text', {
			content: 'Some text here',
		} );
		await selectText( page, '.mighty-press-text', 5, 4 );
		await toolbar( page ).getByRole( 'button', { name: 'Bold' } ).click();
		await textColors( page )
			.getByRole( 'button', { name: 'Custom color' } )
			.click();
		const hex = page
			.locator( '.components-color-picker' )
			.getByRole( 'textbox', { name: 'Hex color' } );
		await hex.fill( 'ff0066' );
		await hex.press( 'Enter' );
		await expect
			.poll( async () => ( await blockAttributes( page, id ) ).content )
			.toContain( 'color: #ff0066' );

		await toolbar( page ).getByRole( 'button', { name: 'Clear' } ).click();
		expect( ( await blockAttributes( page, id ) ).content ).toBe(
			'Some text here'
		);

		await insertBlock( page, 'core/paragraph', { content: 'Core text' } );
		await selectText( page, 'p.wp-block-paragraph', 0, 4 );
		await expect( toolbar( page ) ).toHaveCount( 0 );
	} );

	test( 'highlight and link the selected words', async ( { page } ) => {
		const id = await insertBlock( page, 'mighty-press/text', {
			content: 'Listen live tonight',
		} );
		await selectText( page, '.mighty-press-text', 7, 4 );
		await highlights( page )
			.getByRole( 'button', { name: 'accent' } )
			.click();
		const url = toolbar( page ).getByRole( 'textbox', {
			name: 'Link URL',
		} );
		await url.fill( 'https://example.com/live' );
		await toolbar( page )
			.getByRole( 'checkbox', { name: 'New tab' } )
			.check();
		await url.press( 'Enter' );
		const content = ( await blockAttributes( page, id ) ).content;
		expect( content ).toContain( '<mark' );
		expect( content ).toContain( 'mighty-press-highlight' );
		expect( content ).toContain(
			'background-color: var(--mighty-press-color-accent);'
		);
		expect( content ).toContain( 'href="https://example.com/live"' );
		expect( content ).toContain( 'target="_blank"' );

		const link = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'MightyPress e2e highlight and link',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).getPermalink();
		} );
		await page.goto( link );
		const mark = page.locator(
			'.mighty-press-text mark.mighty-press-highlight'
		);
		await expect( mark ).toHaveText( 'live' );
		const anchor = page.locator(
			'.mighty-press-text a[href="https://example.com/live"]'
		);
		await expect( anchor ).toHaveAttribute( 'rel', /noopener/ );
		expect(
			await mark.evaluate(
				( el ) => window.getComputedStyle( el ).backgroundColor
			)
		).not.toBe( 'rgba(0, 0, 0, 0)' );
	} );
} );
