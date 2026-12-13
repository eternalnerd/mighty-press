import { __ } from '@wordpress/i18n';
import {
	PanelBody,
	RangeControl,
	SelectControl,
	ToggleControl,
} from '@wordpress/components';
import { ColorField, EFFECT_LAYERS } from '@mighty-press/editor';

const LABELS = {
	glow: __( 'Soft glows', 'mighty-press' ),
	aurora: __( 'Aurora', 'mighty-press' ),
	beams: __( 'Light beams', 'mighty-press' ),
	particles: __( 'Particles', 'mighty-press' ),
};

/**
 * The effect layer in the editor canvas: always still while editing.
 *
 * @param {Object} props
 * @param {Object} props.effect The `effect` attribute.
 */
export function Effect( { effect } ) {
	if ( ! EFFECT_LAYERS.includes( effect?.layer ) ) {
		return null;
	}
	return (
		<div
			className={ `mighty-press-section__effect is-${ effect.layer }` }
			aria-hidden="true"
		/>
	);
}

/**
 * Style tab panel for the effect layer.
 *
 * @param {Object} props
 * @param {Object} props.attrs bindAttributes() helper.
 */
export function EffectPanel( { attrs } ) {
	const layer = attrs.get( 'effect.layer' );
	return (
		<PanelBody
			title={ __( 'Background effect', 'mighty-press' ) }
			initialOpen={ false }
		>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Effect', 'mighty-press' ) }
				value={ layer || '' }
				options={ [
					{ value: '', label: __( 'None', 'mighty-press' ) },
					...EFFECT_LAYERS.map( ( value ) => ( {
						value,
						label: LABELS[ value ] || value,
					} ) ),
				] }
				onChange={ ( v ) =>
					attrs.set( 'effect.layer', v || undefined )
				}
			/>
			{ layer && (
				<>
					<ColorField
						label={ __( 'First color', 'mighty-press' ) }
						path="effect.color"
						attrs={ attrs }
					/>
					<ColorField
						label={ __( 'Second color', 'mighty-press' ) }
						path="effect.color2"
						attrs={ attrs }
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Strength', 'mighty-press' ) }
						min={ 0 }
						max={ 1 }
						step={ 0.05 }
						allowReset
						value={ attrs.get( 'effect.opacity' ) ?? 0.6 }
						onChange={ ( v ) =>
							attrs.set( 'effect.opacity', v ?? undefined )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Animate', 'mighty-press' ) }
						help={ __(
							'Slow, endless movement on the page (still while editing). Off for visitors who prefer less motion, and when the site turns animations off.',
							'mighty-press'
						) }
						checked={ !! attrs.get( 'effect.animate' ) }
						onChange={ ( on ) =>
							attrs.set( 'effect.animate', on || undefined )
						}
					/>
					{ attrs.get( 'effect.animate' ) && (
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Seconds per cycle', 'mighty-press' ) }
							min={ 5 }
							max={ 120 }
							allowReset
							value={ attrs.get( 'effect.speed' ) ?? 24 }
							onChange={ ( v ) =>
								attrs.set( 'effect.speed', v ?? undefined )
							}
						/>
					) }
				</>
			) }
		</PanelBody>
	);
}
