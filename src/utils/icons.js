/**
 * Bundled icon set (standard 6.13). Twin: Blocks\Icons in PHP.
 */
import icons from '../../schema/icons.json';
import { svgAttributes, svgMarkup } from './icon-markup';

export const ICONS = icons;

const lookup = ( key ) =>
	typeof key === 'string' && Object.hasOwn( icons, key )
		? icons[ key ]
		: undefined;

/**
 * SVG root attributes for an icon key.
 *
 * @param {string} key   Icon key.
 * @param {string} label Accessible name ('' = decorative).
 * @return {Array|null} Attributes, or null if unknown.
 */
export const iconAttributes = ( key, label = '' ) =>
	svgAttributes( lookup( key ), label );

/**
 * Inline SVG markup, byte-identical to Icons::svg().
 *
 * @param {string} key   Icon key.
 * @param {string} label Accessible name.
 * @return {string} Markup, or '' if unknown.
 */
export const iconMarkup = ( key, label = '' ) =>
	svgMarkup( lookup( key ), label );
