const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame, publish } = require( './helpers' );

const TITLE = 'MightyPress e2e slide groups';

/**
 * Slide markup as the slide editor saves it.
 *
 * @param {string} text Slide text.
 * @param {string} id   uniqueId.
 */
const slideContent = ( text, id ) =>
	`<!-- wp:mighty-press/slide {"uniqueId":"${ id }"} --><!-- wp:mighty-press/text {"content":"${ text }"} /--><!-- /wp:mighty-press/slide -->`;

test( 'slider from a slide group: read-only preview, edit links, front end', async ( {
	page,
} ) => {
	const errors = [];
	await newPost( page, errors );

	// A group with two showing slides (ordered) and one past its end date.
	const fixture = await page.evaluate(
		async ( [ contents ] ) => {
			const api = window.wp.apiFetch;
			const group = await api( {
				path: '/wp/v2/mighty-press-slide-groups',
				method: 'POST',
				data: { name: `E2E shows ${ Date.now() }` },
			} );
			const slide = ( title, order, content, until = '' ) =>
				api( {
					path: '/wp/v2/mighty-press-slides',
					method: 'POST',
					data: {
						title,
						status: 'publish',
						menu_order: order,
						content,
						'mighty-press-slide-groups': [ group.id ],
						meta: { mighty_press_slide_until: until },
					},
				} );
			const second = await slide( 'Second', 2, contents[ 0 ] );
			const first = await slide( 'First', 1, contents[ 1 ] );
			const expired = await slide(
				'Expired',
				0,
				contents[ 2 ],
				'2020-01-01T00:00'
			);
			return {
				group: group.id,
				slides: [ first.id, second.id, expired.id ],
				until: expired.meta.mighty_press_slide_until,
			};
		},
		[
			[
				slideContent( 'Group slide two', 'e2eslg2' ),
				slideContent( 'Group slide one', 'e2eslg1' ),
				slideContent( 'Group slide expired', 'e2eslg0' ),
			],
		]
	);
	expect( fixture.until ).toBe( '2020-01-01 00:00' );

	try {
		const sliderId = await page.evaluate( ( group ) => {
			const block = window.wp.blocks.createBlock( 'mighty-press/slider', {
				label: 'Group shows',
				source: 'group',
				slideGroup: group,
			} );
			window.wp.data
				.dispatch( 'core/block-editor' )
				.insertBlocks( block );
			return block.clientId;
		}, fixture.group );

		const canvas = editorFrame( page );
		const slider = canvas.locator( '.mighty-press-slider.is-slide-group' );
		const slides = slider.locator(
			'.mighty-press-slider__track > [data-type="mighty-press/slide"]'
		);
		await expect( slides ).toHaveCount( 2 );
		await expect( slides.nth( 0 ) ).toContainText( 'Group slide one' );
		await expect( slides.nth( 1 ) ).toContainText( 'Group slide two' );

		// The distinct border and the group tag.
		await expect( slides.nth( 0 ) ).toHaveCSS( 'outline-style', 'dashed' );
		const tag = await slides
			.nth( 0 )
			.evaluate(
				( el ) =>
					el.ownerDocument.defaultView.getComputedStyle(
						el,
						'::before'
					).content
			);
		expect( tag ).toContain( 'Slide group: E2E shows' );

		// Read-only: group slides are inert (can't be clicked into or edited).
		await expect( slides.nth( 0 ) ).toHaveAttribute( 'inert', /.*/ );
		expect(
			await page.evaluate(
				( id ) =>
					window.wp.data
						.select( 'core/block-editor' )
						.getBlockEditingMode( id ),
				await slides.nth( 0 ).evaluate( ( el ) => el.dataset.block )
			)
		).toBe( 'disabled' );

		// Links to edit the current slide and add one to the group.
		await expect(
			slider.getByRole( 'link', { name: 'Edit slide 1' } )
		).toHaveAttribute(
			'href',
			new RegExp(
				`post\\.php\\?post=${ fixture.slides[ 0 ] }&action=edit`
			)
		);
		await slider.getByRole( 'button', { name: 'Show slide 2' } ).click();
		await expect(
			slider.getByRole( 'link', { name: 'Edit slide 2' } )
		).toHaveAttribute(
			'href',
			new RegExp( `post=${ fixture.slides[ 1 ] }&` )
		);
		await expect(
			slider.getByRole( 'link', { name: 'Add slide to group' } )
		).toHaveAttribute(
			'href',
			new RegExp( `mighty_press_slide_group=${ fixture.group }` )
		);

		// The page saves only the reference, never the group's slides.
		const saved = await page.evaluate( () =>
			window.wp.data.select( 'core/editor' ).getEditedPostContent()
		);
		expect( saved ).toContain( `"slideGroup":${ fixture.group }` );
		expect( saved ).not.toContain( 'Group slide one' );
		expect(
			await page.evaluate(
				( id ) =>
					window.wp.data
						.select( 'core/block-editor' )
						.getBlockAttributes( id ).source,
				sliderId
			)
		).toBe( 'group' );

		const url = await publish( page, TITLE );
		await page.goto( url );
		const front = page.getByRole( 'region', { name: 'Group shows' } );
		await expect( front.locator( '.mighty-press-slide' ) ).toHaveText( [
			'Group slide one',
			'Group slide two',
		] );
		await expect(
			front.getByRole( 'button', { name: /Go to slide/ } )
		).toHaveCount( 2 );

		// "Add slide to group" opens a new slide already in the group.
		await page.goto(
			`/wp-admin/post-new.php?post_type=mighty_press_slide&mighty_press_slide_group=${ fixture.group }`
		);
		await page.waitForFunction( () =>
			window.wp?.data?.select( 'core/editor' )?.getCurrentPostType()
		);
		await expect
			.poll( () =>
				page.evaluate( () =>
					window.wp.data
						.select( 'core/editor' )
						.getEditedPostAttribute( 'mighty-press-slide-groups' )
				)
			)
			.toEqual( [ fixture.group ] );

		// Slide settings: Order and Show until, saved with the slide.
		await page.evaluate( () => {
			window.wp.data
				.dispatch( 'core/preferences' )
				.set( 'core/edit-post', 'welcomeGuide', false );
			window.wp.data
				.dispatch( 'core/edit-post' )
				.openGeneralSidebar( 'edit-post/document' );
		} );
		const panel = page.getByRole( 'button', { name: 'Slide settings' } );
		if ( ( await panel.getAttribute( 'aria-expanded' ) ) === 'false' ) {
			await panel.click();
		}
		await page.getByLabel( 'Order', { exact: true } ).fill( '5' );
		await page.getByLabel( 'Show until' ).fill( '2031-05-04T12:30' );
		const newSlide = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'E2E new slide',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			const id = select( 'core/editor' ).getCurrentPostId();
			const post = await window.wp.apiFetch( {
				path: `/wp/v2/mighty-press-slides/${ id }?context=edit`,
			} );
			return {
				id,
				order: post.menu_order,
				until: post.meta.mighty_press_slide_until,
				groups: post[ 'mighty-press-slide-groups' ],
			};
		} );
		fixture.slides.push( newSlide.id );
		expect( newSlide ).toMatchObject( {
			order: 5,
			until: '2031-05-04 12:30',
			groups: [ fixture.group ],
		} );
		await expect(
			page.getByRole( 'checkbox', { name: 'Featured' } )
		).toHaveCount( 0 );
		expect( errors ).toEqual( [] );
	} finally {
		await page.evaluate( async ( { group, slides } ) => {
			const api = window.wp.apiFetch;
			for ( const id of slides ) {
				await api( {
					path: `/wp/v2/mighty-press-slides/${ id }?force=true`,
					method: 'DELETE',
				} );
			}
			await api( {
				path: `/wp/v2/mighty-press-slide-groups/${ group }?force=true`,
				method: 'DELETE',
			} );
		}, fixture );
	}
} );
