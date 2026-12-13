import { __ } from '@wordpress/i18n';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
	__experimentalNumberControl as NumberControl, // eslint-disable-line @wordpress/no-unsafe-wp-apis -- No stable number input yet.
} from '@wordpress/components';
import map from '../../../schema/blocks/progress.json';
import {
	useMightyBlockProps,
	bindAttributes,
	InspectorTabs,
	RangeField,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const attrs = bindAttributes( attributes, setAttributes );
	const max = attributes.max > 0 ? attributes.max : 100;
	const value = Math.max( 0, attributes.value || 0 );
	const percent = Math.min( 100, ( value / max ) * 100 );
	const format = attributes.format || 'percent';
	const affix = ( n ) =>
		`${ attributes.prefix || '' }${ n.toLocaleString() }${ attributes.suffix || '' }`;
	let shown = '';
	if ( format === 'percent' ) {
		shown = `${ Math.round( percent ) }%`;
	} else if ( format === 'value' ) {
		shown = `${ affix( value ) } / ${ affix( max ) }`;
	}
	const blockProps = useMightyBlockProps( map, props );

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Progress', 'mighty-press' ) }>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Label', 'mighty-press' ) }
							value={ attributes.label }
							onChange={ ( label ) => setAttributes( { label } ) }
						/>
						<NumberControl
							__next40pxDefaultSize
							label={ __( 'Value', 'mighty-press' ) }
							value={ attributes.value }
							min={ 0 }
							onChange={ ( next ) =>
								setAttributes( { value: Number( next ) || 0 } )
							}
						/>
						<NumberControl
							__next40pxDefaultSize
							label={ __( 'Goal (maximum)', 'mighty-press' ) }
							value={ attributes.max }
							min={ 1 }
							onChange={ ( next ) =>
								setAttributes( { max: Number( next ) || 100 } )
							}
						/>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Show', 'mighty-press' ) }
							value={ format }
							options={ [
								{
									value: 'percent',
									label: __( 'Percentage', 'mighty-press' ),
								},
								{
									value: 'value',
									label: __(
										'Value of goal',
										'mighty-press'
									),
								},
								{
									value: 'none',
									label: __( 'Nothing', 'mighty-press' ),
								},
							] }
							onChange={ ( next ) =>
								setAttributes( { format: next } )
							}
						/>
						{ format === 'value' && (
							<>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __(
										'Before the number',
										'mighty-press'
									) }
									placeholder="$"
									value={ attributes.prefix }
									onChange={ ( prefix ) =>
										setAttributes( { prefix } )
									}
								/>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __(
										'After the number',
										'mighty-press'
									) }
									placeholder=" listeners"
									value={ attributes.suffix }
									onChange={ ( suffix ) =>
										setAttributes( { suffix } )
									}
								/>
							</>
						) }
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Animate on load', 'mighty-press' ) }
							checked={ !! attributes.animate }
							onChange={ ( animate ) =>
								setAttributes( { animate } )
							}
						/>
					</PanelBody>
				}
				style={
					<>
						<PanelBody title={ __( 'Bar', 'mighty-press' ) }>
							<RangeField
								label={ __( 'Height (px)', 'mighty-press' ) }
								path="height"
								attrs={ attrs }
								min={ 2 }
								max={ 64 }
								fallback={ 12 }
							/>
						</PanelBody>
						<ColorsPanel
							{ ...props }
							initialOpen
							fields={ [
								{
									key: 'bar',
									label: __( 'Bar', 'mighty-press' ),
								},
								{
									key: 'track',
									label: __( 'Track', 'mighty-press' ),
								},
								{
									key: 'text',
									label: __( 'Text', 'mighty-press' ),
								},
							] }
						/>
						<TypographyPanel { ...props } initialOpen={ false } />
						<BorderPanel
							{ ...props }
							style={ false }
							shadow={ false }
						/>
					</>
				}
				advanced={ <AdvancedTab { ...props } padding={ false } /> }
			/>
			<div { ...blockProps }>
				{ ( attributes.label || shown ) && (
					<div className="mighty-press-progress__header">
						<span className="mighty-press-progress__label">
							{ attributes.label }
						</span>
						<span className="mighty-press-progress__value">
							{ shown }
						</span>
					</div>
				) }
				<div className="mighty-press-progress__track">
					<div
						className="mighty-press-progress__bar"
						style={ { width: `${ percent }%` } }
					/>
				</div>
			</div>
		</>
	);
}
