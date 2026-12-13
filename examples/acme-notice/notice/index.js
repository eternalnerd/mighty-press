/**
 * Notice editor script. Plain browser JavaScript (no build step); a real
 * add-on would use JSX and import from '@mighty-press/editor'.
 *
 * @param {Object} wp WordPress globals.
 * @param {Object} mp MightyPress editor library (`mighty-press-editor`).
 */
( function ( wp, mp ) {
	const el = wp.element.createElement;
	const { __ } = wp.i18n;
	const { RichText } = wp.blockEditor;
	const { PanelBody } = wp.components;
	wp.blocks.registerBlockType( 'acme/notice', {
		icon: 'megaphone',
		edit( props ) {
			const { attributes, setAttributes } = props;
			const blockProps = mp.useMightyBlockProps( null, props, {
				role: 'note',
			} );
			return el(
				wp.element.Fragment,
				null,
				el( mp.InspectorTabs, {
					content: el(
						PanelBody,
						{ title: __( 'Notice', 'acme-notice' ) },
						el(
							'p',
							null,
							__(
								'Type the message in the block.',
								'acme-notice'
							)
						)
					),
					style: el(
						wp.element.Fragment,
						null,
						el( mp.ColorsPanel, {
							...props,
							initialOpen: true,
							fields: [
								{
									key: 'text',
									label: __( 'Text color', 'acme-notice' ),
								},
								{
									key: 'background',
									label: __( 'Background', 'acme-notice' ),
								},
							],
						} ),
						el( mp.BorderPanel, props )
					),
					advanced: el( mp.AdvancedTab, props ),
				} ),
				el(
					'div',
					blockProps,
					el( RichText, {
						tagName: 'p',
						identifier: 'message',
						value: attributes.message,
						onChange: ( message ) => setAttributes( { message } ),
						placeholder: __( 'Notice text', 'acme-notice' ),
					} )
				)
			);
		},
		save: () => null,
	} );
} )( window.wp, window.mightyPress.editor );
