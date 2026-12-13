/**
 * Editor and front-end tests against a running WordPress with MightyPress active.
 *
 * Environment:
 *   WP_BASE_URL               Site URL (default http://127.0.0.1:8899)
 *   WP_USERNAME / WP_PASSWORD Admin login (default admin / contents of .wp-dev/admin-password.txt)
 *   PLAYWRIGHT_CHROMIUM_PATH  Optional browser binary, if Playwright's own isn't installed
 *   E2E_KEEP_POSTS            Set to keep the posts the tests publish (deleted after a run by default)
 */
const path = require( 'path' );
const { defineConfig } = require( '@playwright/test' );

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

module.exports = defineConfig( {
	testDir: __dirname,
	testMatch: '*.spec.js',
	outputDir: path.join( __dirname, '../../artifacts/e2e' ),
	globalSetup: require.resolve( './global-setup.js' ),
	globalTeardown: require.resolve( './global-teardown.js' ),
	// Tests share one site and its options, so run them one at a time.
	workers: 1,
	fullyParallel: false,
	timeout: 60_000,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: process.env.WP_BASE_URL || 'http://127.0.0.1:8899',
		storageState: path.join( __dirname, '../../artifacts/e2e/admin.json' ),
		launchOptions: { executablePath },
		screenshot: 'only-on-failure',
		trace: 'retain-on-failure',
	},
} );
