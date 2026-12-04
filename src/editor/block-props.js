import { useBlockProps } from '@wordpress/block-editor';
import { useDevice, useUniqueId, useInstanceCss } from '../hooks';
import { useLayoutGuides } from '../components/layout-guides';
import { wrapperClasses } from '../utils/wrapper';

/**
 * Everything a MightyPress block's edit() needs on its wrapper: a uniqueId,
 * live instance CSS, and the same classes render.php outputs (plus the
 * editor-only layout guides class).
 *
 * @param {Object}   map               Style map (schema/blocks/*.json).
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
	useUniqueId( props );
	const ref = useInstanceCss( map, props.attributes, props.clientId );
	const [ device ] = useDevice();
	const [ guides ] = useLayoutGuides();
	return useBlockProps( {
		ref,
		className: wrapperClasses( map, props.attributes, device, [
			...className,
			// Editor only: outlines from editor-canvas.scss (standard 6.5).
			guides && 'has-mighty-press-guides',
		] ),
		...rest,
	} );
}
