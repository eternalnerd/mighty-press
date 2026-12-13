const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, insertBlock, publish } = require( './helpers' );

test( 'conditional visibility: hidden blocks send no markup', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );
	const ended = await insertBlock( page, 'mighty-press/heading', {
		content: 'Ended',
	} );
	await insertBlock( page, 'mighty-press/heading', {
		content: 'Members',
		visibility: { conditions: { user: 'in' } },
	} );
	await insertBlock( page, 'mighty-press/heading', {
		content: 'Later',
		visibility: { conditions: { from: '2099-01-01' } },
	} );
	await insertBlock( page, 'mighty-press/heading', {
		content: 'Other preset',
		visibility: { conditions: { presets: [ 'no-such-preset' ] } },
	} );
	await insertBlock( page, 'mighty-press/heading', {
		content: 'Always',
	} );

	// Set "Until" through the Visibility panel on the first block.
	await page.evaluate(
		( id ) =>
			window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id ),
		ended
	);
	const popup = page.locator( '.mighty-press-quick-settings' );
	await popup.getByRole( 'tab', { name: 'Advanced' } ).click();
	const visibility = popup.getByRole( 'button', { name: 'Visibility' } );
	if ( ( await visibility.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await visibility.click();
	}
	await popup.getByLabel( 'Until' ).fill( '2020-01-01T10:00' );
	await expect(
		editorFrame( page ).locator( '.mighty-press-heading' ).first()
	).toHaveClass( /has-mighty-press-conditions/ );

	// Every block stays editable in the editor.
	await expect(
		editorFrame( page ).locator( '.mighty-press-heading' )
	).toHaveCount( 5 );

	await page.goto( await publish( page, 'MightyPress e2e conditions' ) );
	await expect( page.locator( '.mighty-press-heading' ) ).toHaveText( [
		'Members',
		'Always',
	] );
	expect( errors ).toEqual( [] );
} );
