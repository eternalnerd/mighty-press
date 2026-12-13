const { test, expect } = require( '@playwright/test' );
const { newPost, editorFrame } = require( './helpers' );

test( 'query loop: date filter and post title bindings', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const token = `mpq${ Date.now() }`;
	const ids = await page.evaluate( async ( word ) => {
		const create = ( title, date ) =>
			window.wp.apiFetch( {
				path: '/wp/v2/posts',
				method: 'POST',
				data: { title, status: 'publish', ...( date ? { date } : {} ) },
			} );
		const fresh = await create( `${ word } fresh` );
		const old = await create( `${ word } old`, '2020-01-01T10:00:00' );
		return [ fresh.id, old.id ];
	}, token );

	await page.evaluate( ( word ) => {
		const { createBlock } = window.wp.blocks;
		const heading = createBlock( 'mighty-press/heading', {
			content: 'Post title',
			level: 3,
			metadata: {
				bindings: {
					content: {
						source: 'mighty-press/post',
						args: { field: 'title' },
					},
				},
			},
		} );
		const loop = createBlock(
			'core/query',
			{
				query: {
					perPage: 5,
					pages: 0,
					offset: 0,
					postType: 'post',
					order: 'desc',
					orderBy: 'date',
					search: word,
					// The token is in this page's own markup too.
					exclude: [
						window.wp.data
							.select( 'core/editor' )
							.getCurrentPostId(),
					],
					sticky: '',
					inherit: false,
					mightyPress: { after: '2025-01-01' },
				},
			},
			[ createBlock( 'core/post-template', {}, [ heading ] ) ]
		);
		window.wp.data.dispatch( 'core/block-editor' ).insertBlocks( loop );
	}, token );

	// Editor preview: only the fresh post, its title shown by the binding.
	// (Core also renders an inert preview copy of the active post.)
	const headings = editorFrame( page ).locator(
		'.mighty-press-heading:not([inert])'
	);
	await expect( headings ).toHaveText( [ `${ token } fresh` ] );

	// Bound text can't be typed over in the canvas.
	await expect( headings.first() ).not.toHaveAttribute(
		'contenteditable',
		'true'
	);

	// The filter panel shows the stored setting.
	const loopId = await page.evaluate(
		() =>
			window.wp.data
				.select( 'core/block-editor' )
				.getBlocks()
				.find( ( b ) => b.name === 'core/query' ).clientId
	);
	await page.evaluate( ( id ) => {
		window.wp.data.dispatch( 'core/block-editor' ).selectBlock( id );
		window.wp.data
			.dispatch( 'core/edit-post' )
			.openGeneralSidebar( 'edit-post/block' );
	}, loopId );
	const sidebar = page.locator( '.block-editor-block-inspector' );
	await expect(
		sidebar.getByRole( 'textbox', { name: 'Published after' } )
	).toHaveValue( '2025-01-01' );

	// A custom-field condition no post meets empties the preview.
	await sidebar.getByRole( 'button', { name: 'Add condition' } ).click();
	await sidebar
		.getByRole( 'textbox', { name: 'Field name' } )
		.fill( 'mp_e2e_missing' );
	await sidebar
		.getByRole( 'combobox', { name: 'Comparison' } )
		.selectOption( 'EXISTS' );
	await expect( headings ).toHaveCount( 0 );
	await sidebar.getByRole( 'button', { name: 'Remove condition' } ).click();
	await expect( headings ).toHaveText( [ `${ token } fresh` ] );

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;
		dispatch( 'core/editor' ).editPost( {
			title: 'MightyPress e2e query loop',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();
		return select( 'core/editor' ).getPermalink();
	} );
	await page.goto( link );
	await expect(
		page.locator( '.wp-block-post .mighty-press-heading' )
	).toHaveText( [ `${ token } fresh` ] );

	// Clean up the two posts.
	await page.goto( '/wp-admin/' );
	await page.evaluate( async ( postIds ) => {
		for ( const id of postIds ) {
			await window.wp.apiFetch( {
				path: `/wp/v2/posts/${ id }?force=true`,
				method: 'DELETE',
			} );
		}
	}, ids );
	expect( errors ).toEqual( [] );
} );

test( 'query loop: featured only', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const token = `mpf${ Date.now() }`;
	const ids = await page.evaluate( async ( word ) => {
		const create = ( title, meta ) =>
			window.wp.apiFetch( {
				path: '/wp/v2/pages',
				method: 'POST',
				data: { title, status: 'publish', meta },
			} );
		const featured = await create( `${ word } featured`, {
			mighty_press_featured: true,
		} );
		const plain = await create( `${ word } plain`, {} );
		return [ featured.id, plain.id ];
	}, token );

	try {
		await page.evaluate( ( word ) => {
			const { createBlock } = window.wp.blocks;
			const heading = createBlock( 'mighty-press/heading', {
				content: 'Title',
				metadata: {
					bindings: {
						content: {
							source: 'mighty-press/post',
							args: { field: 'title' },
						},
					},
				},
			} );
			window.wp.data.dispatch( 'core/block-editor' ).insertBlocks(
				createBlock(
					'core/query',
					{
						query: {
							perPage: 5,
							pages: 0,
							offset: 0,
							postType: 'page',
							order: 'desc',
							orderBy: 'date',
							search: word,
							sticky: '',
							inherit: false,
							mightyPress: { featured: true },
						},
					},
					[ createBlock( 'core/post-template', {}, [ heading ] ) ]
				)
			);
		}, token );
		const headings = editorFrame( page ).locator(
			'.mighty-press-heading:not([inert])'
		);
		await expect( headings ).toHaveText( [ `${ token } featured` ] );

		// The Featured toggle shows in a page's sidebar.
		await page.goto( `/wp-admin/post.php?post=${ ids[ 1 ] }&action=edit` );
		await page.waitForFunction( () =>
			window.wp?.data?.select( 'core/editor' )?.getCurrentPostId()
		);
		// Starter patterns modal for pages.
		const modal = page.getByRole( 'dialog', { name: 'Choose a pattern' } );
		if ( await modal.isVisible().catch( () => false ) ) {
			await page.keyboard.press( 'Escape' );
		}
		await expect( modal ).toBeHidden();
		await page.evaluate( () =>
			window.wp.data
				.dispatch( 'core/edit-post' )
				.openGeneralSidebar( 'edit-post/document' )
		);
		await expect(
			page.getByRole( 'checkbox', { name: 'Featured' } )
		).not.toBeChecked();
	} finally {
		await page.evaluate( async ( postIds ) => {
			for ( const id of postIds ) {
				await window.wp.apiFetch( {
					path: `/wp/v2/pages/${ id }?force=true`,
					method: 'DELETE',
				} );
			}
		}, ids );
	}
	expect( errors ).toEqual( [] );
} );

test( 'query loop: filter by a taxonomy term field', async ( { page } ) => {
	const errors = [];
	await newPost( page, errors );
	const token = `mpt${ Date.now() }`;
	const id = await page.evaluate(
		async ( word ) =>
			(
				await window.wp.apiFetch( {
					path: '/wp/v2/posts',
					method: 'POST',
					data: { title: `${ word } post`, status: 'publish' },
				} )
			).id,
		token
	);

	const show = async ( compare ) => {
		await page.evaluate(
			( [ word, how ] ) => {
				const { createBlock } = window.wp.blocks;
				const editor = window.wp.data.dispatch( 'core/block-editor' );
				editor.resetBlocks( [
					createBlock(
						'core/query',
						{
							query: {
								perPage: 5,
								pages: 0,
								offset: 0,
								postType: 'post',
								order: 'desc',
								orderBy: 'date',
								search: word,
								exclude: [
									window.wp.data
										.select( 'core/editor' )
										.getCurrentPostId(),
								],
								sticky: '',
								inherit: false,
								// No category has this field: EXISTS matches no
								// term (no posts), NOT EXISTS every term.
								mightyPress: {
									termMeta: {
										taxonomy: 'category',
										key: 'mpt_tier',
										compare: how,
									},
								},
							},
						},
						[
							createBlock( 'core/post-template', {}, [
								createBlock( 'core/post-title' ),
							] ),
						]
					),
				] );
			},
			[ token, compare ]
		);
		const link = await page.evaluate( async () => {
			const { dispatch, select } = window.wp.data;
			dispatch( 'core/editor' ).editPost( {
				title: 'MightyPress e2e term meta',
				status: 'publish',
			} );
			await dispatch( 'core/editor' ).savePost();
			return select( 'core/editor' ).getPermalink();
		} );
		const front = await page.context().newPage();
		await front.goto( link );
		// Only this post's loop, not the theme's "More posts" list.
		const count = await front
			.locator( '.wp-block-post-content .wp-block-post-title', {
				hasText: token,
			} )
			.count();
		await front.close();
		return count;
	};

	try {
		expect( await show( 'EXISTS' ) ).toBe( 0 );
		expect( await show( 'NOT EXISTS' ) ).toBe( 1 );

		// The panel shows the term filter for the selected taxonomy.
		await page.evaluate( () => {
			const [ loop ] = window.wp.data
				.select( 'core/block-editor' )
				.getBlocks();
			window.wp.data
				.dispatch( 'core/block-editor' )
				.selectBlock( loop.clientId );
			window.wp.data
				.dispatch( 'core/edit-post' )
				.openGeneralSidebar( 'edit-post/block' );
		} );
		const panel = page.locator( '.mighty-press-query-filters' );
		await expect(
			panel.getByRole( 'combobox', { name: 'Filter by a term field' } )
		).toHaveValue( 'category' );
		await expect(
			panel.getByRole( 'textbox', { name: 'Term field name' } )
		).toHaveValue( 'mpt_tier' );
	} finally {
		await page.evaluate(
			( postId ) =>
				window.wp.apiFetch( {
					path: `/wp/v2/posts/${ postId }?force=true`,
					method: 'DELETE',
				} ),
			id
		);
	}
	expect( errors ).toEqual( [] );
} );
