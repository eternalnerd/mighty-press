import { __ } from '@wordpress/i18n';
import {
	useInnerBlocksProps,
	InnerBlocks,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { useSelect } from '@wordpress/data';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/column.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import {
	InspectorTabs,
	SelectField,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '../../components';

export default function Edit( props ) {
	const { attributes, setAttributes, clientId } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const hasChildren = useSelect(
		( select ) => select( blockEditorStore ).getBlockCount( clientId ) > 0,
		[ clientId ]
	);
	const blockProps = useMightyBlockProps( map, props );
	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		templateLock: false,
		renderAppender: hasChildren
			? InnerBlocks.DefaultBlockAppender
			: InnerBlocks.ButtonBlockAppender,
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Layout', 'mighty-press' ) }>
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
					</PanelBody>
				}
				style={
					<>
						<ColorsPanel
							{ ...props }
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
