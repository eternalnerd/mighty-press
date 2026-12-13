const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, insertBlock, publish } = require( './helpers' );

const SETTINGS = '/wp-admin/options-general.php?page=mighty-press';

const OVERRIDES = {
	color: { primary: '#7a2e8f' },
	schemes: {
		dark: {
			color: {
				background: '#0d0b14',
				text: '#e9e6f2',
				heading: '#ffffff',
				primary: '#c08bff',
			},
		},
		brand: { label: 'Brand band', color: { background: '#7a2e8f' } },
	},
};

const rgb = ( hex ) =>
	`rgb(${ [ 1, 3, 5 ]
		.map( ( i ) => parseInt( hex.slice( i, i + 2 ), 16 ) )
		.join( ', ' ) })`;

// Settings page helpers. Each form posts to admin-post.php and redirects back.
async function saveJson( page, overrides ) {
	await page.goto( SETTINGS );
	await page
		.getByRole( 'textbox', { name: 'Overrides JSON' } )
		.fill( JSON.stringify( overrides ) );
	await page.getByRole( 'button', { name: 'Save JSON' } ).click();
	await page.waitForURL( /mighty-press-notice=saved/ );
}

async function saveSettings( page, { darkMode, globalStyles } ) {
	await page.goto( SETTINGS );
	await page
		.getByRole( 'combobox', { name: 'Dark mode' } )
		.selectOption( darkMode );
	await page
		.getByRole( 'checkbox', { name: 'Use the tokens for the whole site' } )
		.setChecked( globalStyles );
	await page.getByRole( 'button', { name: 'Save settings' } ).click();
	await page.waitForURL( /mighty-press-notice=settings/ );
}

const colors = ( locator ) =>
	locator.evaluate( ( el ) => {
		const style = window.getComputedStyle( el );
		return { background: style.backgroundColor, color: style.color };
	} );

test.describe.serial( 'site styles: dark mode, schemes, presets, fonts', () => {
	let link;

	test.beforeAll( async ( { browser } ) => {
		const page = await browser.newPage();
		await saveJson( page, OVERRIDES );
		await saveSettings( page, { darkMode: 'system', globalStyles: true } );
		await page.close();
	} );

	test.afterAll( async ( { browser } ) => {
		const page = await browser.newPage();
		page.on( 'dialog', ( dialog ) => dialog.accept() );
		await saveSettings( page, { darkMode: 'system', globalStyles: false } );
		// Delete any preset this run saved, then remove the overrides.
		await page.goto( SETTINGS );
		await page
			.getByRole( 'combobox', { name: 'Active preset' } )
			.selectOption( '' );
		await page.getByRole( 'button', { name: 'Switch preset' } ).click();
		await page.waitForURL( /mighty-press-notice=preset/ );
		await page
			.getByRole( 'button', { name: 'Reset to base tokens' } )
			.click();
		await page.waitForURL( /mighty-press-notice=reset/ );
		await page.close();
	} );

	test( 'a section picks a color scheme in the editor', async ( {
		page,
	} ) => {
		const errors = [];
		await newPost( page, errors );
		const id = await insertBlock( page, 'mighty-press/section' );
		await page.evaluate(
			( parent ) =>
				window.wp.data.dispatch( 'core/block-editor' ).insertBlocks(
					window.wp.blocks.createBlock( 'mighty-press/heading', {
						content: 'Inverse band',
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
		const popup = page.locator( '.mighty-press-quick-settings' );
		await popup.getByRole( 'tab', { name: 'Style' } ).click();
		await popup.getByRole( 'button', { name: 'Colors' } ).click();
		const scheme = popup.getByRole( 'combobox', { name: 'Color scheme' } );
		await expect( scheme.locator( 'option' ) ).toContainText( [
			'Default',
			'Inverse',
			'Light',
			'Dark',
			'Brand band',
		] );
		await scheme.selectOption( 'inverse' );

		// The editor page has no scheme attribute, so it is light: inverse is dark.
		const section = editorFrame( page ).locator( '.mighty-press-section' );
		await expect( section ).toHaveClass(
			/has-scheme mighty-press-scheme-inverse/
		);
		expect( ( await colors( section ) ).background ).toBe(
			rgb( '#0d0b14' )
		);

		link = await publish( page, 'MightyPress e2e color schemes' );
		expect( errors ).toEqual( [] );
	} );

	test( 'front end follows the system setting before first paint', async ( {
		page,
	} ) => {
		await page.emulateMedia( { colorScheme: 'light' } );
		await page.goto( link );
		const html = page.locator( 'html' );
		await expect( html ).toHaveAttribute(
			'data-mighty-press-scheme',
			'light'
		);
		expect( ( await colors( page.locator( 'body' ) ) ).background ).toBe(
			rgb( '#ffffff' )
		);
		const section = page.locator( '.mighty-press-section' );
		expect( await colors( section ) ).toEqual( {
			background: rgb( '#0d0b14' ),
			color: rgb( '#e9e6f2' ),
		} );
		expect( ( await colors( section.locator( 'h2' ) ) ).color ).toBe(
			rgb( '#ffffff' )
		);

		await page.emulateMedia( { colorScheme: 'dark' } );
		await page.reload();
		await expect( html ).toHaveAttribute(
			'data-mighty-press-scheme',
			'dark'
		);
		expect( ( await colors( page.locator( 'body' ) ) ).background ).toBe(
			rgb( '#0d0b14' )
		);
		// Inverse of a dark page is light.
		expect( ( await colors( section ) ).background ).toBe(
			rgb( '#ffffff' )
		);
	} );

	test( 'a visitor choice wins and is remembered', async ( { page } ) => {
		await page.emulateMedia( { colorScheme: 'light' } );
		await page.goto( link );
		await page.evaluate( () => window.mightyPressScheme.set( 'dark' ) );
		await page.reload();
		await expect( page.locator( 'html' ) ).toHaveAttribute(
			'data-mighty-press-scheme',
			'dark'
		);
		await page.evaluate( () => window.mightyPressScheme.set( null ) );
		await page.reload();
		await expect( page.locator( 'html' ) ).toHaveAttribute(
			'data-mighty-press-scheme',
			'light'
		);
	} );

	test( 'core blocks get the tokens as presets', async ( { page } ) => {
		await page.goto( link );
		const value = await page.evaluate( () =>
			window
				.getComputedStyle( document.body )
				.getPropertyValue( '--wp--preset--color--mp-primary' )
				.trim()
		);
		// Computed custom properties resolve var(): the preset is the token.
		expect( value ).toBe( OVERRIDES.color.primary );
	} );

	test( 'presets: save the look, switch away and back', async ( {
		page,
	} ) => {
		const primary = async () => {
			await page.goto( link );
			return page.evaluate( () =>
				window
					.getComputedStyle( document.documentElement )
					.getPropertyValue( '--mighty-press-color-primary' )
					.trim()
			);
		};
		await page.emulateMedia( { colorScheme: 'light' } );

		await page.goto( SETTINGS );
		await page
			.getByRole( 'textbox', {
				name: 'Save the current look as a preset',
			} )
			.fill( 'E2E plum' );
		await page.getByRole( 'button', { name: 'Save preset' } ).click();
		await page.waitForURL( /mighty-press-notice=psaved/ );
		await expect(
			page.getByRole( 'combobox', { name: 'Active preset' } )
		).toHaveValue( 'e2e-plum' );
		// The overrides moved into the preset.
		await expect(
			page.getByRole( 'textbox', { name: 'Overrides JSON' } )
		).toHaveValue( '{}' );
		expect( await primary() ).toBe( '#7a2e8f' );

		await page.goto( SETTINGS );
		await page
			.getByRole( 'combobox', { name: 'Active preset' } )
			.selectOption( '' );
		await page.getByRole( 'button', { name: 'Switch preset' } ).click();
		await page.waitForURL( /mighty-press-notice=preset/ );
		expect( await primary() ).toBe( '#2f5bea' );

		await page.goto( SETTINGS );
		await page
			.getByRole( 'combobox', { name: 'Active preset' } )
			.selectOption( 'e2e-plum' );
		await page.getByRole( 'button', { name: 'Switch preset' } ).click();
		await page.waitForURL( /mighty-press-notice=preset/ );
		expect( await primary() ).toBe( '#7a2e8f' );

		page.on( 'dialog', ( dialog ) => dialog.accept() );
		await page.goto( SETTINGS );
		await page
			.getByRole( 'button', { name: 'Delete this preset' } )
			.click();
		await page.waitForURL( /mighty-press-notice=pdeleted/ );
		await expect(
			page.getByRole( 'combobox', { name: 'Active preset' } )
		).toHaveValue( '' );
		// Put the overrides back for the remaining tests.
		await saveJson( page, OVERRIDES );
	} );

	test( 'web fonts: upload adds @font-face, remove deletes it', async ( {
		page,
	} ) => {
		await page.goto( SETTINGS );
		await page
			.getByLabel( 'Family name', { exact: true } )
			.fill( 'E2E Sans' );
		await page.getByLabel( 'Weight', { exact: true } ).fill( '100 900' );
		await page.getByLabel( 'Font file', { exact: true } ).setInputFiles( {
			name: 'e2e-sans.woff2',
			mimeType: 'font/woff2',
			buffer: Buffer.concat( [
				Buffer.from( 'wOF2' ),
				Buffer.alloc( 60 ),
			] ),
		} );
		await page.getByRole( 'button', { name: 'Add font' } ).click();
		await page.waitForURL( /mighty-press-notice=font$/ );

		const faces = async () => {
			await page.goto( link );
			return page.evaluate( () =>
				[ ...document.styleSheets ]
					.flatMap( ( sheet ) => {
						try {
							return [ ...sheet.cssRules ];
						} catch {
							return [];
						}
					} )
					.filter( ( rule ) =>
						rule.cssText.startsWith( '@font-face' )
					)
					.map( ( rule ) => rule.cssText )
					.filter( ( text ) => text.includes( 'E2E Sans' ) )
			);
		};
		const added = await faces();
		expect( added ).toHaveLength( 1 );
		expect( added[ 0 ] ).toMatch( /e2e-sans(-\d+)?\.woff2/ );
		expect( added[ 0 ] ).toContain( 'font-weight: 100 900' );

		await page.goto( SETTINGS );
		await page
			.getByRole( 'row', { name: /E2E Sans/ } )
			.getByRole( 'button', { name: 'Remove' } )
			.click();
		await page.waitForURL( /mighty-press-notice=fdeleted/ );
		expect( await faces() ).toHaveLength( 0 );
	} );

	test( 'a font that is not a font is refused', async ( { page } ) => {
		await page.goto( SETTINGS );
		await page.getByLabel( 'Family name', { exact: true } ).fill( 'Fake' );
		await page.getByLabel( 'Font file', { exact: true } ).setInputFiles( {
			name: 'fake.woff2',
			mimeType: 'font/woff2',
			buffer: Buffer.from( '<?php echo 1; ?>' ),
		} );
		await page.getByRole( 'button', { name: 'Add font' } ).click();
		await page.waitForURL( /mighty-press-notice=finvalid/ );
		await expect( page.getByRole( 'row', { name: /Fake/ } ) ).toHaveCount(
			0
		);
	} );
	test( 'dark mode toggle block and navigation colors', async ( {
		page,
	} ) => {
		const errors = [];
		await newPost( page, errors );
		await page.evaluate( () => {
			const { createBlock } = window.wp.blocks;
			window.wp.data.dispatch( 'core/block-editor' ).insertBlocks( [
				createBlock( 'mighty-press/scheme-toggle', {
					showLabel: true,
				} ),
				createBlock( 'core/navigation', { overlayMenu: 'always' } ),
			] );
		} );
		await page.goto(
			await publish( page, 'MightyPress e2e scheme toggle' )
		);
		await page.emulateMedia( { colorScheme: 'light' } );
		const toggle = page.getByRole( 'button', { name: 'Dark mode' } );
		await expect( toggle ).toHaveAttribute( 'aria-pressed', 'false' );
		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-pressed', 'true' );
		await expect( page.locator( 'html' ) ).toHaveAttribute(
			'data-mighty-press-scheme',
			'dark'
		);
		// Remembered on the next page view.
		await page.reload();
		await expect( toggle ).toHaveAttribute( 'aria-pressed', 'true' );
		await toggle.click();
		await expect( toggle ).toHaveAttribute( 'aria-pressed', 'false' );

		// Navigation overlay uses the page colors, not core's white.
		await page.evaluate( () => window.localStorage.clear() );
		await page.emulateMedia( { colorScheme: 'dark' } );
		await page.reload();
		await page.getByRole( 'button', { name: 'Open menu' } ).click();
		const overlay = page.locator(
			'.wp-block-navigation__responsive-container.is-menu-open'
		);
		await expect( overlay ).toBeVisible();
		expect( ( await colors( overlay ) ).background ).toBe(
			rgb( '#0d0b14' )
		);
		expect( errors ).toEqual( [] );
	} );

	test( 'the editor previews the dark colors on request', async ( {
		page,
	} ) => {
		const errors = [];
		await newPost( page, errors );
		await insertBlock( page, 'mighty-press/heading', { content: 'Dark?' } );
		const body = editorFrame( page ).locator( 'body' );
		const background = () =>
			body.evaluate( ( el ) =>
				el.ownerDocument.defaultView
					.getComputedStyle( el.ownerDocument.documentElement )
					.getPropertyValue( '--mighty-press-color-background' )
					.trim()
			);
		expect( await background() ).not.toBe( '#0d0b14' );

		// Options menu (WordPress 7.2+ nests plugin items under Panels).
		const toggle = async () => {
			// Deselect, so the block toolbar's own Options button is gone.
			await page.evaluate( () =>
				window.wp.data
					.dispatch( 'core/block-editor' )
					.clearSelectedBlock()
			);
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
			await page
				.getByRole( 'menuitemcheckbox', {
					name: /Preview dark colors/,
				} )
				.click();
			await page.keyboard.press( 'Escape' );
			await page.keyboard.press( 'Escape' );
		};
		await toggle();
		await expect
			.poll( () =>
				editorFrame( page )
					.locator( 'html' )
					.getAttribute( 'data-mighty-press-scheme' )
			)
			.toBe( 'dark' );
		expect( await background() ).toBe( '#0d0b14' );

		await toggle();
		await expect
			.poll( () =>
				editorFrame( page )
					.locator( 'html' )
					.getAttribute( 'data-mighty-press-scheme' )
			)
			.toBeNull();
		expect( errors ).toEqual( [] );
	} );
} );
