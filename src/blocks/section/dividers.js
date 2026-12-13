import { __ } from '@wordpress/i18n';
import { PanelBody, SelectControl, ToggleControl } from '@wordpress/components';
import data from '../../../schema/dividers.json';
import { ColorField, SizeField } from '@mighty-press/editor';

const LABELS = {
	wave: __( 'Wave', 'mighty-press' ),
	waves: __( 'Double wave', 'mighty-press' ),
	curve: __( 'Curve', 'mighty-press' ),
	slant: __( 'Slant', 'mighty-press' ),
	triangle: __( 'Triangle', 'mighty-press' ),
	zigzag: __( 'Zigzag', 'mighty-press' ),
};

/**
 * Divider markup, as Render::dividers() prints it.
 *
 * @param {Object} props
 * @param {Object} props.dividers The `dividers` attribute.
 */
export function Dividers( { dividers = {} } ) {
	return [ 'top', 'bottom' ].map( ( side ) => {
		const shape = dividers[ side ]?.shape;
		if ( ! data.shapes[ shape ] ) {
			return null;
		}
		return (
			<div
				key={ side }
				className={ `mighty-press-section__divider is-${ side }${
					dividers[ side ].flip ? ' is-flipped' : ''
				}` }
				aria-hidden="true"
			>
				<svg viewBox={ data.viewBox } preserveAspectRatio="none">
					<path d={ data.shapes[ shape ] } />
				</svg>
			</div>
		);
	} );
}

/**
 * Style tab panel for the top and bottom dividers.
 *
 * @param {Object} props
 * @param {Object} props.attrs bindAttributes() helper.
 */
export function DividersPanel( { attrs } ) {
	const options = [
		{ value: '', label: __( 'None', 'mighty-press' ) },
		...Object.keys( data.shapes ).map( ( value ) => ( {
			value,
			label: LABELS[ value ] || value,
		} ) ),
	];
	return (
		<PanelBody
			title={ __( 'Shape dividers', 'mighty-press' ) }
			initialOpen={ false }
		>
			{ [
				[ 'top', __( 'Top', 'mighty-press' ) ],
				[ 'bottom', __( 'Bottom', 'mighty-press' ) ],
			].map( ( [ side, label ] ) => {
				const shape = attrs.get( `dividers.${ side }.shape` );
				return (
					<div key={ side } className="mighty-press-dividers__side">
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ label }
							value={ shape || '' }
							options={ options }
							onChange={ ( next ) =>
								attrs.set(
									`dividers.${ side }.shape`,
									next || undefined
								)
							}
						/>
						{ shape && (
							<>
								<ColorField
									label={ __( 'Color', 'mighty-press' ) }
									path={ `dividers.${ side }.color` }
									attrs={ attrs }
								/>
								<SizeField
									label={ __( 'Height', 'mighty-press' ) }
									path={ `dividers.${ side }.height` }
									attrs={ attrs }
								/>
								<ToggleControl
									__nextHasNoMarginBottom
									label={ __(
										'Flip sideways',
										'mighty-press'
									) }
									checked={
										!! attrs.get(
											`dividers.${ side }.flip`
										)
									}
									onChange={ ( on ) =>
										attrs.set(
											`dividers.${ side }.flip`,
											on || undefined
										)
									}
								/>
							</>
						) }
					</div>
				);
			} ) }
		</PanelBody>
	);
}
