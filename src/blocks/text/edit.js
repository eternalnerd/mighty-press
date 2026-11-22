import { __ } from '@wordpress/i18n';
import { RichText } from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/text.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import { textStyleClass } from '../../utils/wrapper';
import {
	InspectorTabs,
	SelectField,
	TypographyPanel,
	ColorsPanel,
	AdvancedTab,
	ALIGN_OPTIONS,
} from '../../components';

export default function Edit( props ) {
	const { attributes, setAttributes, insertBlocksAfter, onRemove } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const blockProps = useMightyBlockProps( map, props, {
		className: [ textStyleClass( attributes.typography?.preset, 'body' ) ],
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Text', 'mighty-press' ) }>
						<SelectField
							label={ __( 'Text alignment', 'mighty-press' ) }
							path="textAlign"
							responsive
							attrs={ attrs }
							options={ ALIGN_OPTIONS }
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
									key: 'link',
									label: __( 'Link color', 'mighty-press' ),
								},
							] }
						/>
					</>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<RichText
				{ ...blockProps }
				tagName="p"
				value={ attributes.content }
				onChange={ ( content ) => setAttributes( { content } ) }
				placeholder={ __( 'Write something…', 'mighty-press' ) }
				onRemove={ onRemove }
				__unstableOnSplitAtEnd={ () =>
					insertBlocksAfter?.( createBlock( 'mighty-press/text' ) )
				}
			/>
		</>
	);
}
