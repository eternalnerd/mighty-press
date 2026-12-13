import { useBlockProps } from '@wordpress/block-editor';
import { useDevice, useUniqueId, useInstanceCss } from '../hooks';
import { useLayoutGuides } from '../components/layout-guides';
import { wrapperClasses, htmlAttributes } from '../utils/wrapper';
import { styleMap } from '../utils/blocks';

const NO_MAP = {};

const hasConditions = ( attributes ) =>
	Object.keys( attributes.visibility?.conditions || {} ).length > 0;

/**
 * Everything a MightyPress block's edit() needs on its wrapper: a uniqueId,
 * live instance CSS, and the same classes render.php outputs (plus the
 * editor-only layout guides class).
 *
 * @param {?Object}  map               Style map (schema/blocks/*.json); null for an add-on block's registered map.
 * @param {Object}   props             Block edit props.
 * @param {Object}   options           { className: string[], ...extra block props }.
 * @param {string[]} options.className Extra classes.
 * @return {Object} Props for the wrapper element.
 */
export function useMightyBlockProps(
	map,
	props,
	{ className = [], ...rest } = {}
) {
	const styles = map || styleMap( props.name ) || NO_MAP;
	useUniqueId( props );
	const ref = useInstanceCss( styles, props.attributes, props.clientId );
	const [ device ] = useDevice();
	const [ guides ] = useLayoutGuides();
	return useBlockProps( {
		ref,
		className: wrapperClasses( styles, props.attributes, device, [
			...className,
			// Editor only: outlines from editor-canvas.scss (standard 6.5).
			guides && 'has-mighty-press-guides',
			// Editor only: a marker for blocks with "Show only when" conditions (6.12).
			hasConditions( props.attributes ) && 'has-mighty-press-conditions',
		] ),
		// data-* only in the editor: aria-*, role and the rest would change
		// how the editor itself is announced (standard 6.10).
		...Object.fromEntries(
			Object.entries(
				htmlAttributes( props.attributes.htmlAttributes )
			).filter( ( [ name ] ) => name.startsWith( 'data-' ) )
		),
		...rest,
	} );
}
