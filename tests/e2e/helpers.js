/**
 * Small editor helpers built on the public wp.data API.
 */
const { expect } = require( '@playwright/test' );

/**
 * Open a new post in the block editor with the welcome guide off.
 *
 * @param {import('@playwright/test').Page} page   Page.
 * @param {string[]}                        errors Collects console errors.
 */
async function newPost( page, errors = [] ) {
	page.on( 'console', ( msg ) => {
		if ( msg.type() === 'error' ) {
			errors.push( msg.text() );
		}
	} );
	page.on( 'pageerror', ( err ) => errors.push( err.message ) );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForFunction(
		() =>
			window.wp?.data?.select( 'core/block-editor' ) &&
			window.mightyPress?.editor
	);
	await page.evaluate( () => {
		const prefs = window.wp.data.dispatch( 'core/preferences' );
		prefs.set( 'core/edit-post', 'welcomeGuide', false );
		prefs.set( 'core', 'fixedToolbar', false );
	} );
	await expect( editorFrame( page ).locator( 'body' ) ).toBeVisible();
}

/**
 * The editor canvas iframe.
 *
 * @param {import('@playwright/test').Page} page Page.
 */
const editorFrame = ( page ) =>
	page.frameLocator( 'iframe[name="editor-canvas"]' );

/**
 * Insert a block, select it, and return its clientId.
 *
 * @param {import('@playwright/test').Page} page       Page.
 * @param {string}                          name       Block name.
 * @param {Object}                          attributes Attributes.
 * @return {Promise<string>} clientId.
 */
async function insertBlock( page, name, attributes = {} ) {
	return page.evaluate(
		( [ blockName, attrs ] ) => {
			const block = window.wp.blocks.createBlock( blockName, attrs );
			window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( block );
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( block.clientId );
			return block.clientId;
		},
		[ name, attributes ]
	);
}

/**
 * Attributes of a block.
 *
 * @param {import('@playwright/test').Page} page     Page.
 * @param {string}                          clientId Block clientId.
 */
const blockAttributes = ( page, clientId ) =>
	page.evaluate(
		( id ) =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlockAttributes( id ),
		clientId
	);

/**
 * Open the block settings sidebar.
 *
 * @param {import('@playwright/test').Page} page Page.
 */
async function openBlockSidebar( page ) {
	await page.evaluate( () =>
		window.wp.data
			.dispatch( 'core/edit-post' )
			.openGeneralSidebar( 'edit-post/block' )
	);
	await expect(
		page.locator( '.mighty-press-inspector-tabs' )
	).toBeVisible();
}

/**
 * Publish the post being edited and return its permalink.
 *
 * @param {import('@playwright/test').Page} page  Page.
 * @param {string}                          title Post title.
 * @return {Promise<string>} Permalink.
 */
async function publish( page, title ) {
	return page.evaluate( async ( postTitle ) => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: postTitle,
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	}, title );
}

module.exports = {
	publish,
	newPost,
	editorFrame,
	insertBlock,
	blockAttributes,
	openBlockSidebar,
};
