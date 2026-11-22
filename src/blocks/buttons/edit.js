import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/buttons.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import {
	InspectorTabs,
	SelectField,
	SizeField,
	AdvancedTab,
} from '../../components';

const ALLOWED = [ 'mighty-press/button' ];
const TEMPLATE = [ [ 'mighty-press/button' ] ];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const blockProps = useMightyBlockProps( map, props );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: ALLOWED,
		template: TEMPLATE,
		orientation: 'horizontal',
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Layout', 'mighty-press' ) }>
						<SelectField
							label={ __( 'Justification', 'mighty-press' ) }
							path="justify"
							responsive
							attrs={ attrs }
							options={ [
								{
									value: 'left',
									label: __( 'Left', 'mighty-press' ),
								},
								{
									value: 'center',
									label: __( 'Center', 'mighty-press' ),
								},
								{
									value: 'right',
									label: __( 'Right', 'mighty-press' ),
								},
								{
									value: 'between',
									label: __(
										'Space between',
										'mighty-press'
									),
								},
							] }
						/>
						<SizeField
							label={ __(
								'Space between buttons',
								'mighty-press'
							) }
							path="gap"
							attrs={ attrs }
						/>
					</PanelBody>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<div { ...innerBlocksProps } />
		</>
	);
}
