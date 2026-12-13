const { test, expect } = require( '@playwright/test' );
const { newPost, insertBlock, publish } = require( './helpers' );

const SETTINGS = '/wp-admin/options-general.php?page=mighty-press';
const WIDTHS = { desktop: 1280, tablet: 900, mobile: 390 };

test( 'front end at desktop, tablet and mobile widths: per-device values and visibility', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );
	await insertBlock( page, 'mighty-press/heading', {
		content: 'Aligned per device',
		textAlign: { desktop: 'left', tablet: 'center', mobile: 'right' },
	} );
	await insertBlock( page, 'mighty-press/text', {
		content: 'Not on phones',
		visibility: { hideOnMobile: true },
	} );
	await insertBlock( page, 'mighty-press/text', {
		content: 'Only on phones',
		visibility: { hideOnDesktop: true, hideOnTablet: true },
	} );
	const link = await publish( page, 'MightyPress e2e responsive' );
	expect( errors ).toEqual( [] );

	const expected = {
		desktop: { align: 'left', notPhones: true, phonesOnly: false },
		tablet: { align: 'center', notPhones: true, phonesOnly: false },
		mobile: { align: 'right', notPhones: false, phonesOnly: true },
	};
	for ( const [ device, width ] of Object.entries( WIDTHS ) ) {
		await page.setViewportSize( { width, height: 900 } );
		await page.goto( link );
		const heading = page.locator( '.mighty-press-heading', {
			hasText: 'Aligned per device',
		} );
		expect(
			await heading.evaluate(
				( el ) => window.getComputedStyle( el ).textAlign
			),
			device
		).toBe( expected[ device ].align );
		const notPhones = page.getByText( 'Not on phones' );
		const phonesOnly = page.getByText( 'Only on phones' );
		await ( expected[ device ].notPhones
			? expect( notPhones, device ).toBeVisible()
			: expect( notPhones, device ).toBeHidden() );
		await ( expected[ device ].phonesOnly
			? expect( phonesOnly, device ).toBeVisible()
			: expect( phonesOnly, device ).toBeHidden() );
	}
} );

test( 'settings: export, reset and import round trip', async ( { page } ) => {
	page.on( 'dialog', ( dialog ) => dialog.accept() );
	const json = page.getByRole( 'textbox', { name: 'Overrides JSON' } );
	const overrides = { color: { primary: '#123456' }, radius: { md: '9px' } };

	await page.goto( SETTINGS );
	await json.fill( JSON.stringify( overrides ) );
	await page.getByRole( 'button', { name: 'Save JSON' } ).click();
	await page.waitForURL( /mighty-press-notice=saved/ );

	try {
		const [ download ] = await Promise.all( [
			page.waitForEvent( 'download' ),
			page.getByRole( 'link', { name: 'Export overrides' } ).click(),
		] );
		const file = await download.path();
		const exported = JSON.parse(
			require( 'fs' ).readFileSync( file, 'utf8' )
		);
		expect( exported.plugin ).toBe( 'mighty-press' );
		expect( exported.overrides ).toMatchObject( overrides );

		await page
			.getByRole( 'button', { name: 'Reset to base tokens' } )
			.click();
		await page.waitForURL( /mighty-press-notice=reset/ );
		expect( JSON.parse( ( await json.inputValue() ) || '{}' ) ).toEqual(
			{}
		);

		await page.getByLabel( 'Import a JSON export' ).setInputFiles( file );
		await page
			.getByRole( 'button', { name: 'Import', exact: true } )
			.click();
		await page.waitForURL( /mighty-press-notice=imported/ );
		expect( JSON.parse( await json.inputValue() ) ).toMatchObject(
			overrides
		);
		// The compiled tokens follow.
		expect(
			await page.evaluate( () =>
				window
					.getComputedStyle( document.documentElement )
					.getPropertyValue( '--mighty-press-color-primary' )
					.trim()
			)
		).toBe( '#123456' );
	} finally {
		await page.goto( SETTINGS );
		await page
			.getByRole( 'button', { name: 'Reset to base tokens' } )
			.click();
		await page.waitForURL( /mighty-press-notice=reset/ );
	}
} );
