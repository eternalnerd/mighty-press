import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import map from '../../../schema/blocks/accordion.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SizeField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

const ALLOWED = [ 'mighty-press/accordion-item' ];
const TEMPLATE = [
	[ 'mighty-press/accordion-item', {}, [ [ 'mighty-press/text' ] ] ],
	[ 'mighty-press/accordion-item', {}, [ [ 'mighty-press/text' ] ] ],
];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const iconStyle = attributes.iconStyle || 'chevron';
	const blockProps = useMightyBlockProps( map, props, {
		className: [ `is-icon-${ iconStyle }` ],
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Accordion', 'mighty-press' ) }>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'One open at a time', 'mighty-press' ) }
							checked={ !! attributes.single }
							onChange={ ( single ) =>
								setAttributes( { single } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'FAQ for search engines',
								'mighty-press'
							) }
							help={ __(
								'Adds FAQ structured data (questions and answers) to the page.',
								'mighty-press'
							) }
							checked={ !! attributes.faqSchema }
							onChange={ ( faqSchema ) =>
								setAttributes( { faqSchema } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Icon', 'mighty-press' ) }
							value={ iconStyle }
							options={ [
								{
									value: 'chevron',
									label: __( 'Arrow', 'mighty-press' ),
								},
								{
									value: 'plus',
									label: __( 'Plus', 'mighty-press' ),
								},
								{
									value: 'none',
									label: __( 'None', 'mighty-press' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { iconStyle: next } )
							}
						/>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
					</PanelBody>
				}
				style={
					<>
						<ColorsPanel
							{ ...props }
							initialOpen
							fields={ [
								{
									key: 'title',
									label: __( 'Title', 'mighty-press' ),
								},
								{
									key: 'titleBackground',
									label: __(
										'Title background',
										'mighty-press'
									),
								},
								{
									key: 'icon',
									label: __( 'Icon', 'mighty-press' ),
								},
								{
									key: 'text',
									label: __( 'Content text', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __(
										'Item background',
										'mighty-press'
									),
								},
							] }
						/>
						<TypographyPanel { ...props } initialOpen={ false } />
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<div { ...innerBlocksProps } />
		</>
	);
}
