import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/icon-list.json';
import {
	useMightyBlockProps,
	bindAttributes,
	textStyleClass,
	InspectorTabs,
	SelectField,
	SizeField,
	TypographyPanel,
	ColorsPanel,
	AdvancedTab,
	IconPicker,
} from '@mighty-press/editor';

const ALLOWED = [ 'mighty-press/icon-list-item' ];
const TEMPLATE = [
	[ 'mighty-press/icon-list-item', {} ],
	[ 'mighty-press/icon-list-item', {} ],
	[ 'mighty-press/icon-list-item', {} ],
];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const preset = attributes.typography?.preset;
	const blockProps = useMightyBlockProps( map, props, {
		className: [ preset && textStyleClass( preset, '' ) ],
	} );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
		templateLock: false,
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'List', 'mighty-press' ) }>
						<IconPicker
							label={ __(
								'Icon for every item',
								'mighty-press'
							) }
							value={ attributes.icon }
							allowNone={ false }
							onChange={ ( icon ) => setAttributes( { icon } ) }
						/>
						<SelectField
							label={ __( 'Layout', 'mighty-press' ) }
							path="layout"
							responsive
							attrs={ attrs }
							options={ [
								{
									value: 'vertical',
									label: __( 'One per line', 'mighty-press' ),
								},
								{
									value: 'inline',
									label: __( 'In a row', 'mighty-press' ),
								},
							] }
						/>
						<SizeField
							label={ __( 'Gap', 'mighty-press' ) }
							path="gap"
							attrs={ attrs }
						/>
						<SelectField
							label={ __( 'Icon size', 'mighty-press' ) }
							path="iconSize"
							attrs={ attrs }
							options={ [
								{
									value: 'small',
									label: __( 'Small', 'mighty-press' ),
								},
								{
									value: 'medium',
									label: __( 'Medium', 'mighty-press' ),
								},
								{
									value: 'large',
									label: __( 'Large', 'mighty-press' ),
								},
							] }
						/>
					</PanelBody>
				}
				style={
					<>
						<TypographyPanel { ...props } defaultPreset="body" />
						<ColorsPanel
							{ ...props }
							fields={ [
								{
									key: 'text',
									label: __( 'Text color', 'mighty-press' ),
								},
								{
									key: 'icon',
									label: __( 'Icon color', 'mighty-press' ),
								},
							] }
						/>
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<ul { ...innerBlocksProps } />
		</>
	);
}
