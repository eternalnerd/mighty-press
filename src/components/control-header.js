import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { desktop, tablet, mobile, reset as resetIcon } from '@wordpress/icons';
import { useDevice } from '../hooks';

const DEVICE_ICONS = { desktop, tablet, mobile };
const DEVICE_LABELS = {
	desktop: __( 'Desktop', 'mighty-press' ),
	tablet: __( 'Tablet', 'mighty-press' ),
	mobile: __( 'Mobile', 'mighty-press' ),
};

export function DeviceSwitcher() {
	const [ device, setDevice ] = useDevice();
	return (
		<span className="mighty-press-device-switcher">
			{ Object.keys( DEVICE_ICONS ).map( ( key ) => (
				<Button
					key={ key }
					size="small"
					icon={ DEVICE_ICONS[ key ] }
					label={ DEVICE_LABELS[ key ] }
					isPressed={ device === key }
					onClick={ () => setDevice( key ) }
				/>
			) ) }
		</span>
	);
}

/**
 * Label row: label, "changed" dot, device switcher, reset button (standard 6.2).
 *
 * @param {Object}   props
 * @param {string}   props.label      Label.
 * @param {boolean}  props.changed    Whether the value differs from default.
 * @param {Function} props.onReset    Reset handler.
 * @param {boolean}  props.responsive Show device switcher.
 */
export function ControlHeader( { label, changed, onReset, responsive } ) {
	return (
		<div className="mighty-press-control-header">
			<span className="mighty-press-control-header__label">
				{ label }
				{ changed && (
					<span
						className="mighty-press-control-header__dot"
						title={ __( 'Changed from default', 'mighty-press' ) }
					/>
				) }
			</span>
			<span className="mighty-press-control-header__actions">
				{ responsive && <DeviceSwitcher /> }
				<Button
					size="small"
					icon={ resetIcon }
					label={ __( 'Reset to default', 'mighty-press' ) }
					disabled={ ! changed }
					onClick={ onReset }
				/>
			</span>
		</div>
	);
}
