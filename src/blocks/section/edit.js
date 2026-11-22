import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import { PanelBody, SelectControl } from '@wordpress/components';
import map from '../../../schema/blocks/section.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import {
	InspectorTabs,
	SizeField,
	BackgroundPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	SelectField,
} from '../../components';

const TAGS = [
	'section',
	'div',
	'header',
	'footer',
	'main',
	'aside',
	'article',
];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const Tag = TAGS.includes( attributes.tagName )
		? attributes.tagName
		: 'section';

	const blockProps = useMightyBlockProps( map, props, {
		className: [ attributes.background?.overlayColor && 'has-overlay' ],
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'mighty-press-section__inner' },
		{ templateLock: false }
	);

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Layout', 'mighty-press' ) }>
						<SizeField
							label={ __( 'Content width', 'mighty-press' ) }
							path="innerWidth"
							category="width"
							attrs={ attrs }
						/>
						<SizeField
							label={ __( 'Minimum height', 'mighty-press' ) }
							path="minHeight"
							attrs={ attrs }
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
							] }
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'HTML element', 'mighty-press' ) }
							value={ Tag }
							options={ TAGS.map( ( t ) => ( {
								value: t,
								label: `<${ t }>`,
							} ) ) }
							onChange={ ( tagName ) =>
								setAttributes( { tagName } )
							}
						/>
					</PanelBody>
				}
				style={
					<>
						<BackgroundPanel { ...props } />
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
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<Tag { ...blockProps }>
				<div { ...innerBlocksProps } />
			</Tag>
		</>
	);
}
