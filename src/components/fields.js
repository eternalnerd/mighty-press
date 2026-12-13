import { useDevice } from '../hooks';
import {
	getDeviceValue,
	setDeviceValue,
	inheritedValue,
	hasValue,
} from '../utils/attributes';
import { ControlHeader } from './control-header';

/**
 * A labelled control with reset. Children render the input.
 *
 * @param {Object}   props
 * @param {string}   props.label    Label.
 * @param {*}        props.value    Value.
 * @param {Function} props.onChange Change handler.
 * @param {Function} props.children (value, onChange) => element.
 * @param {string}   [props.help]   Help text under the input.
 */
export function Field( { label, value, onChange, children, help } ) {
	return (
		<div className="mighty-press-field">
			<ControlHeader
				label={ label }
				changed={ hasValue( value ) }
				onReset={ () => onChange( undefined ) }
			/>
			{ children( value, onChange ) }
			{ help && (
				<p className="components-base-control__help">{ help }</p>
			) }
		</div>
	);
}

/**
 * Like Field, but the value is { desktop, tablet, mobile } and the input edits
 * the current preview device. Smaller devices show what they inherit.
 *
 * @param {Object}   props
 * @param {string}   props.label    Label.
 * @param {*}        props.value    Responsive value.
 * @param {Function} props.onChange Change handler.
 * @param {Function} props.children (deviceValue, setDeviceValue, { device, inherited }) => element.
 */
export function ResponsiveField( { label, value, onChange, children } ) {
	const [ device ] = useDevice();
	const current = getDeviceValue( value, device );
	const inherited =
		current === undefined ? inheritedValue( value, device ) : undefined;
	return (
		<div className="mighty-press-field">
			<ControlHeader
				label={ label }
				responsive
				changed={ hasValue( value ) }
				onReset={ () => onChange( undefined ) }
			/>
			{ children(
				current,
				( next ) => onChange( setDeviceValue( value, device, next ) ),
				{ device, inherited }
			) }
		</div>
	);
}
