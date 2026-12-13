import { iconAttributes, ICONS } from '../utils/icons';

const REACT_NAMES = {
	class: 'className',
	'stroke-width': 'strokeWidth',
	'aria-hidden': 'aria-hidden',
};

/**
 * A bundled icon as an inline SVG element (same markup as the front end).
 *
 * @param {Object} props
 * @param {string} props.name  Icon key.
 * @param {string} props.label Accessible name ('' = decorative).
 */
export function MightyIcon( { name, label = '' } ) {
	const attributes = iconAttributes( name, label );
	if ( ! attributes ) {
		return null;
	}
	const props = Object.fromEntries(
		attributes.map( ( [ key, value ] ) => [
			REACT_NAMES[ key ] || key,
			value,
		] )
	);
	return (
		<svg
			{ ...props }
			dangerouslySetInnerHTML={ { __html: ICONS[ name ].body } }
		/>
	);
}
