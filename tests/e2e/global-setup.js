/**
 * Log in once as admin and save the session for every test.
 */
const fs = require( 'fs' );
const path = require( 'path' );
const { chromium } = require( '@playwright/test' );

function password() {
	if ( process.env.WP_PASSWORD ) {
		return process.env.WP_PASSWORD;
	}
	const file = path.join( __dirname, '../../.wp-dev/admin-password.txt' );
	return fs.existsSync( file ) ? fs.readFileSync( file, 'utf8' ).trim() : '';
}

module.exports = async ( config ) => {
	const { baseURL, storageState, launchOptions } = config.projects[ 0 ].use;
	const browser = await chromium.launch( launchOptions );
	const page = await browser.newPage( { baseURL } );
	await page.goto( '/wp-login.php' );
	await page.fill( '#user_login', process.env.WP_USERNAME || 'admin' );
	await page.fill( '#user_pass', password() );
	await Promise.all( [
		page.waitForURL( /wp-admin/ ),
		page.click( '#wp-submit' ),
	] );
	await page.context().storageState( { path: storageState } );
	await browser.close();
};
