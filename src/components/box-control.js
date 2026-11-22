import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { link, linkOff } from '@wordpress/icons';
import { TokenSizeControl, TokenSelectControl } from './token-controls';

const SIDES = [ 'top', 'right', 'bottom', 'left' ];

const SIDE_LABELS = {
	top: __( 'Top', 'mighty-press' ),
	right: __( 'Right', 'mighty-press' ),
	bottom: __( 'Bottom', 'mighty-press' ),
	left: __( 'Left', 'mighty-press' ),
};

const CORNER_LABELS = {
	top: __( 'Top left', 'mighty-press' ),
	right: __( 'Top right', 'mighty-press' ),
	bottom: __( 'Bottom right', 'mighty-press' ),
	left: __( 'Bottom left', 'mighty-press' ),
};

/**
 * Four sides (or corners), linked by default (standard 5.3).
 *
 * @param {Object}   props
 * @param {Object}   props.value     { top, right, bottom, left, linked }.
 * @param {Function} props.onChange  Change handler.
 * @param {string}   props.category  Token path ("space", "radius").
 * @param {boolean}  props.corners   Label as corners.
 * @param {Object}   props.inherited Inherited value.
 */
export function BoxControl( {
	value,
	onChange,
	category = 'space',
	corners = false,
	inherited,
} ) {
	const box = value || {};
	const linked = box.linked !== false;
	const labels = corners ? CORNER_LABELS : SIDE_LABELS;

	const toggle = (
		<Button
			size="small"
			icon={ linked ? link : linkOff }
			label={
				linked
					? __( 'Unlink sides', 'mighty-press' )
					: __( 'Link sides', 'mighty-press' )
			}
			isPressed={ linked }
			onClick={ () => onChange( { ...box, linked: ! linked } ) }
		/>
	);

	if ( linked ) {
		return (
			<div className="mighty-press-box-control">
				<div className="mighty-press-box-control__linked">
					<TokenSizeControl
						category={ category }
						value={ box.top }
						inherited={ value ? undefined : inherited?.top }
						onChange={ ( next ) =>
							onChange(
								Object.fromEntries( [
									...SIDES.map( ( side ) => [ side, next ] ),
									[ 'linked', true ],
								] )
							)
						}
					/>
					{ toggle }
				</div>
			</div>
		);
	}

	return (
		<div className="mighty-press-box-control">
			<div className="mighty-press-box-control__grid">
				{ SIDES.map( ( side ) => (
					<div
						key={ side }
						className="mighty-press-box-control__side"
					>
						<span className="mighty-press-box-control__side-label">
							{ labels[ side ] }
						</span>
						<TokenSelectControl
							category={ category }
							label={ labels[ side ] }
							value={ box[ side ] }
							onChange={ ( next ) =>
								onChange( {
									...box,
									[ side ]: next,
									linked: false,
								} )
							}
						/>
					</div>
				) ) }
			</div>
			{ toggle }
		</div>
	);
}
