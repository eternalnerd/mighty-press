/**
 * After a run, delete the posts the tests published (titles starting with
 * "MightyPress e2e"), so repeated runs don't pile up on a shared site.
 * Set E2E_KEEP_POSTS=1 to keep them for inspection.
 */
const { chromium } = require( '@playwright/test' );

const PREFIX = 'MightyPress e2e';

module.exports = async ( config ) => {
	if ( process.env.E2E_KEEP_POSTS ) {
		return;
	}
	const { baseURL, storageState, launchOptions } = config.projects[ 0 ].use;
	const browser = await chromium.launch( launchOptions );
	try {
		const page = await browser.newPage( { baseURL, storageState } );
		// Any admin page loads wp.apiFetch with a REST nonce.
		await page.goto( '/wp-admin/edit.php' );
		await page.waitForFunction( () => window.wp?.apiFetch );
		const removed = await page.evaluate( async ( prefix ) => {
			let count = 0;
			for ( const type of [ 'posts', 'pages' ] ) {
				for ( let round = 0; round < 20; round++ ) {
					const found = await window.wp.apiFetch( {
						path: `/wp/v2/${ type }?context=edit&per_page=100&status=publish,draft,pending,private,future&search=${ encodeURIComponent(
							prefix
						) }&_fields=id,title`,
					} );
					const ours = found.filter( ( post ) =>
						post.title?.raw?.startsWith( prefix )
					);
					if ( ! ours.length ) {
						break;
					}
					for ( const post of ours ) {
						await window.wp.apiFetch( {
							path: `/wp/v2/${ type }/${ post.id }?force=true`,
							method: 'DELETE',
						} );
						count++;
					}
				}
			}
			return count;
		}, PREFIX );
		if ( removed ) {
			process.stdout.write( `Removed ${ removed } e2e test post(s)\n` );
		}
	} catch ( error ) {
		// Cleanup must never fail the run.
		process.stdout.write( `e2e cleanup skipped: ${ error.message }\n` );
	} finally {
		await browser.close();
	}
};
