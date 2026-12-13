/**
 * Extension API helpers (design standard 3.5).
 */

/** Extension API version (semver). Twin: MIGHTY_PRESS_API_VERSION in includes/api.php. */
export const API_VERSION = '1.2.0';

/**
 * Attributes every MightyPress block has; added server side to add-on blocks
 * that don't declare them. Twin: Registry::COMMON_ATTRIBUTES.
 */
export const COMMON_ATTRIBUTES = {
	uniqueId: { type: 'string' },
	anchor: { type: 'string' },
	customCss: { type: 'string' },
	blockStyle: { type: 'string' },
	htmlAttributes: { type: 'array' },
	visibility: { type: 'object' },
	spacing: { type: 'object' },
	motion: { type: 'object' },
};

/**
 * Whether a block is MightyPress's own or an add-on registered with
 * mighty_press_register_block().
 *
 * @param {string} name Block name.
 * @return {boolean} Whether it is.
 */
export function isMightyBlock( name ) {
	return (
		typeof name === 'string' &&
		( name.startsWith( 'mighty-press/' ) ||
			!! window.mightyPress?.blocks?.includes?.( name ) )
	);
}

/**
 * An add-on block's style map, sent by the server (MightyPress's own blocks
 * import theirs).
 *
 * @param {string} name Block name.
 * @return {Object|undefined} Style map.
 */
export function styleMap( name ) {
	return window.mightyPress?.styleMaps?.[ name ];
}
