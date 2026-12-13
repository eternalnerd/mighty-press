import { __ } from '@wordpress/i18n';
import { RichText } from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { PanelBody } from '@wordpress/components';
import map from '../../../schema/blocks/icon-list-item.json';
import {
	useMightyBlockProps,
	InspectorTabs,
	ColorsPanel,
	AdvancedTab,
	IconPicker,
	MightyIcon,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes, context, insertBlocksAfter } = props;
	const icon = attributes.icon || context[ 'mighty-press/icon' ] || 'check';
	const blockProps = useMightyBlockProps( map, props );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Item', 'mighty-press' ) }>
						<IconPicker
							label={ __( 'Icon for this item', 'mighty-press' ) }
							value={ attributes.icon }
							onChange={ ( next ) =>
								setAttributes( { icon: next } )
							}
						/>
					</PanelBody>
				}
				style={
					<ColorsPanel
						{ ...props }
						initialOpen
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
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<li { ...blockProps }>
				<MightyIcon name={ icon } />
				<RichText
					identifier="text"
					tagName="span"
					className="mighty-press-icon-list-item__text"
					value={ attributes.text }
					onChange={ ( text ) => setAttributes( { text } ) }
					placeholder={ __( 'List item', 'mighty-press' ) }
					__unstableOnSplitAtEnd={ () =>
						insertBlocksAfter?.(
							createBlock( 'mighty-press/icon-list-item' )
						)
					}
				/>
			</li>
		</>
	);
}
