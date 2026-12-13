import { __ } from '@wordpress/i18n';
import { RichText } from '@wordpress/block-editor';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import map from '../../../schema/blocks/live-indicator.json';
import {
	useMightyBlockProps,
	InspectorTabs,
	TypographyPanel,
	ColorsPanel,
	BorderPanel,
	AdvancedTab,
} from '@mighty-press/editor';

export default function Edit( props ) {
	const { attributes, setAttributes } = props;
	const kind = attributes.indicator === 'bars' ? 'bars' : 'dot';
	const blockProps = useMightyBlockProps( map, props, {
		className: [
			`is-indicator-${ kind }`,
			attributes.animate ? 'is-animated' : '',
		],
	} );
	const spans = kind === 'bars' ? [ 1, 2, 3, 4 ] : [ 1 ];

	return (
		<>
			<InspectorTabs
				content={
					<PanelBody title={ __( 'Live indicator', 'mighty-press' ) }>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Indicator', 'mighty-press' ) }
							value={ kind }
							options={ [
								{
									value: 'dot',
									label: __( 'Pulsing dot', 'mighty-press' ),
								},
								{
									value: 'bars',
									label: __(
										'Equalizer bars',
										'mighty-press'
									),
								},
							] }
							onChange={ ( indicator ) =>
								setAttributes( { indicator } )
							}
						/>
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __( 'Animate', 'mighty-press' ) }
							help={ __(
								'Stays still for people who prefer reduced motion.',
								'mighty-press'
							) }
							checked={ !! attributes.animate }
							onChange={ ( animate ) =>
								setAttributes( { animate } )
							}
						/>
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'Indicator size (px)',
								'mighty-press'
							) }
							min={ 4 }
							max={ 64 }
							allowReset
							value={ attributes.size }
							onChange={ ( size ) => setAttributes( { size } ) }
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
									key: 'indicator',
									label: __( 'Indicator', 'mighty-press' ),
								},
								{
									key: 'text',
									label: __( 'Text', 'mighty-press' ),
								},
								{
									key: 'background',
									label: __( 'Background', 'mighty-press' ),
								},
							] }
						/>
						<TypographyPanel { ...props } initialOpen={ false } />
						<BorderPanel { ...props } />
					</>
				}
				advanced={ <AdvancedTab { ...props } /> }
			/>
			<div { ...blockProps }>
				<span
					className="mighty-press-live-indicator__signal"
					aria-hidden="true"
				>
					{ spans.map( ( n ) => (
						<span key={ n } />
					) ) }
				</span>
				<RichText
					tagName="span"
					className="mighty-press-live-indicator__label"
					value={ attributes.label }
					allowedFormats={ [] }
					placeholder={ __( 'Live', 'mighty-press' ) }
					onChange={ ( label ) => setAttributes( { label } ) }
				/>
			</div>
		</>
	);
}
