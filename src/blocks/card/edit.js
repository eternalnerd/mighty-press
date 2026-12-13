import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps, InnerBlocks } from '@wordpress/block-editor';
import { PanelBody, TextControl } from '@wordpress/components';
import map from '../../../schema/blocks/card.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	SizeField,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	LinkToolbar,
} from '@mighty-press/editor';

const TEMPLATE = [
	[ 'mighty-press/image', {} ],
	[ 'mighty-press/heading', { level: 3, content: '' } ],
	[ 'mighty-press/text', {} ],
];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const blockProps = useMightyBlockProps( map, props, {
		className: [ attributes.url && 'has-link' ],
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
		templateLock: false,
		renderAppender: InnerBlocks.DefaultBlockAppender,
	} );

	return (
		<>
			<LinkToolbar
				url={ attributes.url }
				opensInNewTab={ attributes.opensInNewTab }
				onChange={ setAttributes }
			/>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Card', 'mighty-press' ) }>
						<SelectField
							label={ __( 'Orientation', 'mighty-press' ) }
							path="orientation"
							responsive
							attrs={ attrs }
							options={ [
								{
									value: 'vertical',
									label: __( 'Stacked', 'mighty-press' ),
								},
								{
									value: 'horizontal',
									label: __( 'Side by side', 'mighty-press' ),
								},
							] }
						/>
						<SelectField
							label={ __( 'Vertical alignment', 'mighty-press' ) }
							path="verticalAlign"
							attrs={ attrs }
							options={ [
								{
									value: 'top',
									label: __( 'Top', 'mighty-press' ),
								},
								{
									value: 'center',
									label: __( 'Center', 'mighty-press' ),
								},
								{
									value: 'bottom',
									label: __( 'Bottom', 'mighty-press' ),
								},
								{
									value: 'stretch',
									label: __( 'Stretch', 'mighty-press' ),
								},
							] }
						/>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
						{ attributes.url && (
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Link label', 'mighty-press' ) }
								help={ __(
									'Read by screen readers for the card link, e.g. "Read: Summer festival".',
									'mighty-press'
								) }
								value={ attributes.linkLabel }
								onChange={ ( linkLabel ) =>
									setAttributes( { linkLabel } )
								}
							/>
						) }
					</PanelBody>
				}
				style={
					<>
						<ColorsPanel
							{ ...props }
							scheme
							initialOpen
							fields={ [
								{
									key: 'text',
									label: __( 'Text color', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __(
										'Background color',
										'mighty-press'
									),
								},
							] }
						/>
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...innerBlocksProps } />
		</>
	);
}
