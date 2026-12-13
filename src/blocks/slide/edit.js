import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/slide.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	SizeField,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

const TEMPLATE = [
	[ 'mighty-press/heading', { level: 3 } ],
	[ 'mighty-press/text' ],
];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const blockProps = useMightyBlockProps( map, props );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		template: TEMPLATE,
		templateLock: false,
	} );
	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Slide', 'mighty-press' ) }>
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
							] }
						/>
						<SizeField
							label={ __( 'Minimum height', 'mighty-press' ) }
							path="minHeight"
							attrs={ attrs }
						/>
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
