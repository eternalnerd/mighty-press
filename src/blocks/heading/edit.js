import { __, sprintf } from '@wordpress/i18n';
import { RichText, BlockControls } from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { PanelBody, ToolbarDropdownMenu } from '@wordpress/components';
import {
	headingLevel1,
	headingLevel2,
	headingLevel3,
	headingLevel4,
	headingLevel5,
	headingLevel6,
} from '@wordpress/icons';
import map from '../../../schema/blocks/heading.json';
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

const LEVEL_ICONS = [
	headingLevel1,
	headingLevel2,
	headingLevel3,
	headingLevel4,
	headingLevel5,
	headingLevel6,
];

export default function Edit( props ) {
	const { attributes, setAttributes, insertBlocksAfter } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const level = Math.min( Math.max( attributes.level || 2, 1 ), 6 );
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			textStyleClass( attributes.typography?.preset, `h${ level }` ),
		],
	} );

	return (
		<>
			<BlockControls group="block">
				<ToolbarDropdownMenu
					icon={ LEVEL_ICONS[ level - 1 ] }
					label={ __( 'Heading level', 'mighty-press' ) }
					controls={ LEVEL_ICONS.map( ( icon, i ) => ( {
						icon,
						title: sprintf(
							/* translators: %d: heading level. */
							__( 'Heading %d', 'mighty-press' ),
							i + 1
						),
						isActive: level === i + 1,
						onClick: () => setAttributes( { level: i + 1 } ),
					} ) ) }
				/>
			</BlockControls>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Heading', 'mighty-press' ) }>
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
						<TypographyPanel
							{ ...props }
							defaultPreset={ `h${ level }` }
						/>
						<ColorsPanel
							{ ...props }
							fields={ [
								{
									key: 'text',
									label: __( 'Text color', 'mighty-press' ),
								},
							] }
						/>
					</>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<RichText
				{ ...blockProps }
				tagName={ `h${ level }` }
				value={ attributes.content }
				onChange={ ( content ) => setAttributes( { content } ) }
				placeholder={ __( 'Heading', 'mighty-press' ) }
				__unstableOnSplitAtEnd={ () =>
					insertBlocksAfter?.( createBlock( 'mighty-press/text' ) )
				}
			/>
		</>
	);
}
