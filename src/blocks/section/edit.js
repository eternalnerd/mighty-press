import { __ } from '@wordpress/i18n';
import { useInnerBlocksProps } from '@wordpress/block-editor';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/section.json';
import { Dividers, DividersPanel } from './dividers';
import { Effect, EffectPanel } from './effect';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SizeField,
	BackgroundPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	SelectField,
	backgroundClasses,
} from '@mighty-press/editor';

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

	const sticky = Object.values( attributes.sticky || {} ).includes( 'on' );
	const pinned = sticky || !! attributes.overlay;

	const blockProps = useMightyBlockProps( map, props, {
		className: backgroundClasses( attributes ),
	} );
	const innerBlocksProps = useInnerBlocksProps(
		{ className: 'mighty-press-section__inner' },
		{ templateLock: false }
	);

	return (
		<>
			<InspectorTabs
				content={
					<>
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
								label={ __(
									'Vertical alignment',
									'mighty-press'
								) }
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
						<PanelBody
							title={ __( 'Position', 'mighty-press' ) }
							initialOpen={ pinned }
						>
							<SelectField
								label={ __(
									'Stick to the top when scrolling',
									'mighty-press'
								) }
								path="sticky"
								responsive
								attrs={ attrs }
								options={ [
									{
										value: 'on',
										label: __( 'Yes', 'mighty-press' ),
									},
									{
										value: 'off',
										label: __( 'No', 'mighty-press' ),
									},
								] }
							/>
							{ sticky && (
								<SizeField
									label={ __(
										'Distance from the top',
										'mighty-press'
									) }
									path="stickyOffset"
									attrs={ attrs }
								/>
							) }
							<ToggleControl
								__nextHasNoMarginBottom
								label={ __(
									'Overlay the next section',
									'mighty-press'
								) }
								help={ __(
									'Takes no space: the section below (e.g. a hero) starts underneath it. Use for a transparent header. Shown in place in the editor.',
									'mighty-press'
								) }
								checked={ !! attributes.overlay }
								onChange={ ( overlay ) =>
									setAttributes( { overlay } )
								}
							/>
							{ pinned && (
								<RangeControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __(
										'Background blur (px)',
										'mighty-press'
									) }
									help={ __(
										'Blurs what scrolls underneath. Needs a see-through background color.',
										'mighty-press'
									) }
									min={ 0 }
									max={ 40 }
									allowReset
									value={ attributes.backdropBlur }
									onChange={ ( backdropBlur ) =>
										setAttributes( {
											backdropBlur:
												backdropBlur || undefined,
										} )
									}
								/>
							) }
						</PanelBody>
					</>
				}
				style={
					<>
						<BackgroundPanel { ...props } />
						<EffectPanel attrs={ attrs } />
						<DividersPanel attrs={ attrs } />
						<ColorsPanel
							{ ...props }
							scheme
							fields={ [
								{
									key: 'text',
									label: __( 'Text color', 'mighty-press' ),
								},
								{
									key: 'link',
									label: __( 'Link color', 'mighty-press' ),
								},
								...( pinned
									? [
											{
												key: 'stuckText',
												label: __(
													'Text when scrolled',
													'mighty-press'
												),
											},
											{
												key: 'stuckBackground',
												label: __(
													'Background when scrolled',
													'mighty-press'
												),
											},
										]
									: [] ),
							] }
						/>
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<Tag { ...blockProps }>
				<Effect effect={ attributes.effect } />
				<Dividers dividers={ attributes.dividers } />
				<div { ...innerBlocksProps } />
			</Tag>
		</>
	);
}
