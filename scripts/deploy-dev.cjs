/**
 * Upload mighty-press.zip to a WordPress dev site through wp-admin, replace the
 * installed copy, make sure it's active, and check the editor loads the new build.
 *
 * Run through `npm run deploy:dev` (builds and zips first).
 *
 * Environment (read from .wp-dev/remote.env if present, real env wins):
 *   WP_BASE_URL, WP_USERNAME, WP_PASSWORD   Site and admin login (required)
 *   PLAYWRIGHT_CHROMIUM_PATH                Optional browser binary
 *
 * The REST API can't install plugin zips, so this drives the upload form.
 */
/* eslint-disable no-console */
const fs = require( 'fs' );
const path = require( 'path' );
const { chromium } = require( '@playwright/test' );

const ROOT = path.join( __dirname, '..' );
const ZIP = path.join( ROOT, 'mighty-press.zip' );
const PLUGIN_FILE = 'mighty-press/mighty-press.php';

/**
 * Load KEY=value lines (optionally quoted) without overriding the real env.
 *
 * @param {string} file Env file.
 */
function loadEnv( file ) {
	if ( ! fs.existsSync( file ) ) {
		return;
	}
	for ( const line of fs.readFileSync( file, 'utf8' ).split( '\n' ) ) {
		const match = line.match( /^\s*([A-Z_][A-Z0-9_]*)=(.*)$/ );
		if ( ! match || process.env[ match[ 1 ] ] !== undefined ) {
			continue;
		}
		let value = match[ 2 ].trim();
		if ( /^(['"]).*\1$/.test( value ) ) {
			value = value.slice( 1, -1 );
		}
		process.env[ match[ 1 ] ] = value;
	}
}

function fail( message ) {
	console.error( `✘ ${ message }` );
	process.exit( 1 );
}

async function main() {
	loadEnv( path.join( ROOT, '.wp-dev/remote.env' ) );
	const { WP_BASE_URL, WP_USERNAME, WP_PASSWORD } = process.env;
	if ( ! WP_BASE_URL || ! WP_USERNAME || ! WP_PASSWORD ) {
		fail(
			'Set WP_BASE_URL, WP_USERNAME and WP_PASSWORD (or create .wp-dev/remote.env).'
		);
	}
	if ( ! fs.existsSync( ZIP ) ) {
		fail(
			'mighty-press.zip not found. Run `npm run deploy:dev`, which builds it.'
		);
	}
	const base = WP_BASE_URL.replace( /\/$/, '' );
	const editorAsset = fs.readFileSync(
		path.join( ROOT, 'build/editor.asset.php' ),
		'utf8'
	);
	const expectedVer = editorAsset.match( /'version' => '([^']+)'/ )?.[ 1 ];

	const browser = await chromium.launch( {
		executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
	} );
	const page = await browser.newPage( { baseURL: base } );
	try {
		console.log( `→ Logging in to ${ base }` );
		await page.goto( '/wp-login.php' );
		await page.fill( '#user_login', WP_USERNAME );
		await page.fill( '#user_pass', WP_PASSWORD );
		await Promise.all( [
			page.waitForLoadState( 'load' ),
			page.click( '#wp-submit' ),
		] );
		if ( ! page.url().includes( '/wp-admin' ) ) {
			fail( 'Login failed. Check WP_USERNAME / WP_PASSWORD.' );
		}

		console.log( '→ Uploading mighty-press.zip' );
		await page.goto( '/wp-admin/plugin-install.php?tab=upload' );
		await page.setInputFiles( '#pluginzip', ZIP );
		// Wait for the result page itself; 'load' alone can resolve on the form page.
		await Promise.all( [
			page.waitForURL( /update\.php\?action=upload-plugin/ ),
			page.click( '#install-plugin-submit' ),
		] );
		await page.waitForLoadState( 'load' );

		// Already installed: WordPress asks before replacing it.
		const replace = page.locator( 'a.update-from-upload-overwrite' );
		if ( await replace.count() ) {
			console.log( '→ Replacing the installed version' );
			await Promise.all( [
				page.waitForURL( /overwrite=update-plugin/ ),
				replace.click(),
			] );
			await page.waitForLoadState( 'load' );
		}
		const result = await page.locator( '.wrap' ).innerText();
		if ( ! /Plugin (installed|updated) successfully/i.test( result ) ) {
			fail( `Install did not finish:\n${ result.trim() }` );
		}

		console.log( '→ Making sure it is active' );
		await page.goto( '/wp-admin/plugins.php' );
		const row = page.locator(
			`#the-list tr[data-plugin="${ PLUGIN_FILE }"]`
		);
		if ( ! ( await row.count() ) ) {
			fail( `${ PLUGIN_FILE } is not listed on the Plugins page.` );
		}
		if (
			! ( await row.evaluate( ( tr ) =>
				tr.classList.contains( 'active' )
			) )
		) {
			await Promise.all( [
				page.waitForURL( /[?&]activate=true/ ),
				row.locator( '.activate a' ).click(),
			] );
		}
		const active = await page
			.locator( `#the-list tr[data-plugin="${ PLUGIN_FILE }"]` )
			.evaluate( ( tr ) => tr.classList.contains( 'active' ) );
		if ( ! active ) {
			fail( 'Plugin did not activate.' );
		}
		const version = await page
			.locator(
				`#the-list tr[data-plugin="${ PLUGIN_FILE }"] .plugin-version-author-uri`
			)
			.innerText();

		console.log( '→ Checking the editor loads this build' );
		await page.goto( '/wp-admin/post-new.php' );
		await page.waitForFunction( () => window.mightyPress?.editor, null, {
			timeout: 30_000,
		} );
		const src = await page
			.locator( 'script[src*="mighty-press/build/editor.js"]' )
			.getAttribute( 'src' );
		if ( expectedVer && ! src.includes( `ver=${ expectedVer }` ) ) {
			fail(
				`Editor still serves an old build (${ src }); expected ver=${ expectedVer }.`
			);
		}

		console.log(
			`✔ Deployed and active: ${ version.split( '|' )[ 0 ].trim() }, editor build ${ expectedVer }`
		);
	} finally {
		await browser.close();
	}
}

main().catch( ( error ) => fail( error.message ) );
