import { __ } from '@wordpress/i18n';
import { PanelBody, SelectControl, TextControl } from '@wordpress/components';
import map from '../../../schema/blocks/icon.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	SelectField,
	RangeField,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
	LinkToolbar,
	IconPicker,
	MightyIcon,
} from '@mighty-press/editor';

export const SHAPES = [ 'none', 'circle', 'rounded', 'square' ];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const shape = SHAPES.includes( attributes.shape )
		? attributes.shape
		: 'none';
	const blockProps = useMightyBlockProps( map, props, {
		className: [ `is-shape-${ shape }` ],
	} );

	return (
		<>
			<LinkToolbar
				url={ attributes.url }
				opensInNewTab={ attributes.opensInNewTab }
				onChange={ setAttributes }
			/>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Icon', 'mighty-press' ) }>
						<IconPicker
							value={ attributes.icon }
							allowNone={ false }
							onChange={ ( icon ) => setAttributes( { icon } ) }
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Label', 'mighty-press' ) }
							help={ __(
								'Read by screen readers. Leave empty if the icon is decorative (required when it links).',
								'mighty-press'
							) }
							value={ attributes.label }
							onChange={ ( label ) => setAttributes( { label } ) }
						/>
						<SelectField
							label={ __( 'Alignment', 'mighty-press' ) }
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
							] }
						/>
					</PanelBody>
				}
				style={
					<>
						<PanelBody
							title={ __( 'Size & shape', 'mighty-press' ) }
						>
							<RangeField
								label={ __( 'Size (px)', 'mighty-press' ) }
								path="size"
								attrs={ attrs }
								min={ 8 }
								max={ 320 }
								fallback={ 48 }
							/>
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Shape', 'mighty-press' ) }
								value={ shape }
								options={ [
									{
										value: 'none',
										label: __( 'None', 'mighty-press' ),
									},
									{
										value: 'circle',
										label: __( 'Circle', 'mighty-press' ),
									},
									{
										value: 'rounded',
										label: __(
											'Rounded square',
											'mighty-press'
										),
									},
									{
										value: 'square',
										label: __( 'Square', 'mighty-press' ),
									},
								] }
								onChange={ ( next ) =>
									setAttributes( { shape: next } )
								}
							/>
						</PanelBody>
						<ColorsPanel
							{ ...props }
							initialOpen
							fields={ [
								{
									key: 'icon',
									label: __( 'Icon color', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __( 'Shape color', 'mighty-press' ),
								},
								{
									key: 'iconHover',
									label: __(
										'Icon color on hover',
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
			<div { ...blockProps }>
				<span className="mighty-press-icon-block__inner">
					<MightyIcon
						name={ attributes.icon }
						label={ attributes.label }
					/>
				</span>
			</div>
		</>
	);
}
