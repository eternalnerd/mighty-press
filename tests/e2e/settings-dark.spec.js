const { test, expect } = require( '@playwright/test' );

const SETTINGS = '/wp-admin/options-general.php?page=mighty-press';
const DARK = { background: '#101014', text: '#e8e8ec', heading: '#ffffff' };

async function fillDark( page, values ) {
	for ( const [ key, value ] of Object.entries( values ) ) {
		await page.locator( `#mp-dark-${ key }` ).fill( value );
	}
	await page.getByRole( 'button', { name: 'Save tokens' } ).click();
	await page.waitForURL( /mighty-press-notice=saved/ );
}

test( 'dark colors on the settings page, with a contrast check', async ( {
	page,
} ) => {
	await page.goto( SETTINGS );
	await expect(
		page.getByRole( 'heading', { name: 'Dark colors' } )
	).toBeVisible();

	// Live contrast table: light only until a dark value is typed.
	const table = page.locator( '#mp-contrast table' );
	await expect( table.locator( 'thead th' ) ).toHaveCount( 2 );
	await expect(
		table.getByRole( 'row', { name: /Text on background/ } )
	).toContainText( /\d+\.\d\d:1 passes/ );
	await page.locator( '#mp-dark-text-muted' ).fill( '#202024' );
	await page.locator( '#mp-dark-background' ).fill( '#101014' );
	await expect( table.locator( 'thead th' ) ).toHaveCount( 3 );
	await expect(
		table
			.getByRole( 'row', { name: /Muted text on background/ } )
			.locator( 'td' )
			.nth( 1 )
	).toContainText( 'too low' );
	await page.locator( '#mp-dark-text-muted' ).fill( '' );

	try {
		await fillDark( page, DARK );
		const overrides = JSON.parse(
			await page
				.getByRole( 'textbox', { name: 'Overrides JSON' } )
				.inputValue()
		);
		expect( overrides.schemes.dark.color ).toEqual( DARK );
		await expect( page.locator( '#mp-dark-background' ) ).toHaveValue(
			DARK.background
		);
		await expect(
			page.locator( '#mp-dark-background' ).locator( '..' )
		).toHaveClass( /is-changed/ );
	} finally {
		await page.goto( SETTINGS );
		await fillDark(
			page,
			Object.fromEntries( Object.keys( DARK ).map( ( k ) => [ k, '' ] ) )
		);
	}
	const after = JSON.parse(
		( await page
			.getByRole( 'textbox', { name: 'Overrides JSON' } )
			.inputValue() ) || '{}'
	);
	expect( after.schemes ).toBeUndefined();
} );
