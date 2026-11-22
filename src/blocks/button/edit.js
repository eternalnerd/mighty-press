import { __ } from '@wordpress/i18n';
import { RichText } from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/button.json';
import { useMightyBlockProps } from '../shared';
import { bindAttributes } from '../../utils/attributes';
import { textStyleClass } from '../../utils/wrapper';
import {
	InspectorTabs,
	SelectField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '../../components';

export const VARIANTS = [ 'fill', 'outline', 'text' ];

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const variant = VARIANTS.includes( attributes.variant )
		? attributes.variant
		: 'fill';
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			`mighty-press-button--${ variant }`,
			textStyleClass( attributes.typography?.preset, 'button' ),
		],
	} );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Button', 'mighty-press' ) }>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Link', 'mighty-press' ) }
							type="url"
							placeholder="https://"
							value={ attributes.url }
							onChange={ ( url ) => setAttributes( { url } ) }
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Open in new tab', 'mighty-press' ) }
							checked={ attributes.opensInNewTab }
							onChange={ ( opensInNewTab ) =>
								setAttributes( { opensInNewTab } )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Link rel', 'mighty-press' ) }
							help={ __(
								'For example: nofollow sponsored',
								'mighty-press'
							) }
							value={ attributes.rel }
							onChange={ ( rel ) => setAttributes( { rel } ) }
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Style', 'mighty-press' ) }
							value={ variant }
							options={ [
								{
									value: 'fill',
									label: __( 'Fill', 'mighty-press' ),
								},
								{
									value: 'outline',
									label: __( 'Outline', 'mighty-press' ),
								},
								{
									value: 'text',
									label: __( 'Text only', 'mighty-press' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { variant: next } )
							}
						/>
						<SelectField
							label={ __( 'Width', 'mighty-press' ) }
							path="width"
							responsive
							attrs={ attrs }
							options={ [
								{
									value: 'auto',
									label: __( 'Fit content', 'mighty-press' ),
								},
								{
									value: 'full',
									label: __( 'Full width', 'mighty-press' ),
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
									label: __( 'Text', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __( 'Background', 'mighty-press' ),
								},
								{
									key: 'border',
									label: __( 'Border', 'mighty-press' ),
								},
								{
									key: 'textHover',
									label: __(
										'Text on hover',
										'mighty-press'
									),
								},
								{
									key: 'backgroundHover',
									label: __(
										'Background on hover',
										'mighty-press'
									),
								},
								{
									key: 'borderHover',
									label: __(
										'Border on hover',
										'mighty-press'
									),
								},
							] }
						/>
						<TypographyPanel
							{ ...props }
							defaultPreset="button"
							initialOpen={ false }
						/>
						<BorderPanel { ...props } style={ false } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<RichText
				{ ...blockProps }
				tagName="span"
				value={ attributes.text }
				onChange={ ( text ) => setAttributes( { text } ) }
				placeholder={ __( 'Button text', 'mighty-press' ) }
				allowedFormats={ [ 'core/bold', 'core/italic' ] }
				withoutInteractiveFormatting
			/>
		</>
	);
}
