import { __ } from '@wordpress/i18n';
import { useState, useId } from '@wordpress/element';
import { Button, SearchControl, BaseControl } from '@wordpress/components';
import { ICONS } from '../utils/icons';
import { MightyIcon } from './icon';

/**
 * Pick an icon from the bundled set (standard 6.13).
 *
 * @param {Object}   props
 * @param {string}   props.label     Label.
 * @param {string}   props.value     Icon key.
 * @param {Function} props.onChange  Called with a key, or undefined for none.
 * @param {boolean}  props.allowNone Offer "None".
 */
export function IconPicker( { label, value, onChange, allowNone = true } ) {
	const [ search, setSearch ] = useState( '' );
	const id = useId();
	const keys = Object.keys( ICONS ).filter( ( key ) =>
		key.includes( search.trim().toLowerCase().replace( /\s+/g, '-' ) )
	);
	return (
		<BaseControl
			__nextHasNoMarginBottom
			id={ id }
			label={ label || __( 'Icon', 'mighty-press' ) }
			className="mighty-press-icon-picker"
		>
			<SearchControl
				__nextHasNoMarginBottom
				label={ __( 'Search icons', 'mighty-press' ) }
				value={ search }
				onChange={ setSearch }
			/>
			<div
				id={ id }
				className="mighty-press-icon-picker__grid"
				role="listbox"
				aria-label={ label || __( 'Icon', 'mighty-press' ) }
			>
				{ allowNone && (
					<Button
						role="option"
						aria-selected={ ! value }
						isPressed={ ! value }
						label={ __( 'No icon', 'mighty-press' ) }
						onClick={ () => onChange( undefined ) }
						size="compact"
					>
						—
					</Button>
				) }
				{ keys.map( ( key ) => (
					<Button
						key={ key }
						role="option"
						aria-selected={ value === key }
						isPressed={ value === key }
						label={ key.replace( /-/g, ' ' ) }
						showTooltip
						onClick={ () => onChange( key ) }
						size="compact"
					>
						<MightyIcon name={ key } />
					</Button>
				) ) }
			</div>
		</BaseControl>
	);
}
