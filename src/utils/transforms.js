/**
 * Block transforms between core text blocks and MightyPress blocks
 * (standard 3.6). Content, level, alignment, anchor and links carry over;
 * core-only styling is dropped, MightyPress styling resets to defaults.
 */
import { createBlock } from '@wordpress/blocks';

const ALIGNS = [ 'left', 'center', 'right', 'justify' ];

/**
 * Rich text (string or RichTextData) as an HTML string.
 *
 * @param {*} value Attribute value.
 * @return {string} HTML.
 */
export const html = ( value ) => ( value ? String( value ) : '' );

/**
 * Text alignment of a core block as a MightyPress per-device value. Current
 * core keeps it in `style.typography.textAlign`; older versions used
 * `textAlign` (heading) or `align` (paragraph).
 *
 * @param {Object} attrs Core block attributes.
 * @return {Object|undefined} { desktop } value.
 */
export const toAlign = ( attrs ) => {
	const align = [
		attrs.style?.typography?.textAlign,
		attrs.textAlign,
		attrs.align,
	].find( ( value ) => ALIGNS.includes( value ) );
	return align ? { desktop: align } : undefined;
};

/**
 * Core attributes for a text alignment.
 *
 * @param {Object|string} align MightyPress value.
 * @return {Object} `{ style: { typography: { textAlign } } }` or {}.
 */
const coreAlign = ( align ) => {
	const value = fromAlign( align );
	return value ? { style: { typography: { textAlign: value } } } : {};
};

/**
 * MightyPress per-device alignment (or plain string) back to core.
 *
 * @param {Object|string} align MightyPress value.
 * @return {string|undefined} Core alignment.
 */
export const fromAlign = ( align ) => {
	const value = typeof align === 'string' ? align : align?.desktop;
	return ALIGNS.includes( value ) ? value : undefined;
};

/**
 * Core button attributes to MightyPress button attributes.
 *
 * @param {Object} attrs Core button attributes.
 * @return {Object} MightyPress attributes.
 */
export const fromCoreButton = ( attrs ) => ( {
	text: html( attrs.text ),
	url: attrs.url || '',
	opensInNewTab: attrs.linkTarget === '_blank',
	rel: attrs.rel || '',
	...( attrs.anchor ? { anchor: attrs.anchor } : {} ),
} );

/**
 * MightyPress button attributes to core button attributes.
 *
 * @param {Object} attrs MightyPress attributes.
 * @return {Object} Core attributes.
 */
export const toCoreButton = ( attrs ) => ( {
	text: html( attrs.text ),
	url: attrs.url || undefined,
	linkTarget: attrs.opensInNewTab ? '_blank' : undefined,
	rel: attrs.rel || undefined,
	...( attrs.anchor ? { anchor: attrs.anchor } : {} ),
} );

export const headingTransforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/heading' ],
			transform: ( attrs ) =>
				createBlock( 'mighty-press/heading', {
					content: html( attrs.content ),
					level: attrs.level || 2,
					textAlign: toAlign( attrs ),
					anchor: attrs.anchor,
				} ),
		},
		{
			type: 'block',
			blocks: [ 'core/paragraph', 'mighty-press/text' ],
			transform: ( attrs ) =>
				createBlock( 'mighty-press/heading', {
					content: html( attrs.content ),
					textAlign:
						attrs.textAlign && typeof attrs.textAlign === 'object'
							? attrs.textAlign
							: toAlign( attrs ),
					anchor: attrs.anchor,
				} ),
		},
	],
	to: [
		{
			type: 'block',
			blocks: [ 'core/heading' ],
			transform: ( attrs ) =>
				createBlock( 'core/heading', {
					content: html( attrs.content ),
					level: attrs.level || 2,
					...coreAlign( attrs.textAlign ),
					anchor: attrs.anchor,
				} ),
		},
	],
};

export const textTransforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/paragraph' ],
			transform: ( attrs ) =>
				createBlock( 'mighty-press/text', {
					content: html( attrs.content ),
					textAlign: toAlign( attrs ),
					anchor: attrs.anchor,
				} ),
		},
		{
			type: 'block',
			blocks: [ 'mighty-press/heading' ],
			transform: ( attrs ) =>
				createBlock( 'mighty-press/text', {
					content: html( attrs.content ),
					textAlign: attrs.textAlign,
					anchor: attrs.anchor,
				} ),
		},
	],
	to: [
		{
			type: 'block',
			blocks: [ 'core/paragraph' ],
			transform: ( attrs ) =>
				createBlock( 'core/paragraph', {
					content: html( attrs.content ),
					...coreAlign( attrs.textAlign ),
					anchor: attrs.anchor,
				} ),
		},
	],
};

export const buttonsTransforms = {
	from: [
		{
			type: 'block',
			blocks: [ 'core/buttons' ],
			transform: ( attrs, inner = [] ) =>
				createBlock(
					'mighty-press/buttons',
					{},
					inner
						.filter( ( block ) => block.name === 'core/button' )
						.map( ( block ) =>
							createBlock(
								'mighty-press/button',
								fromCoreButton( block.attributes )
							)
						)
				),
		},
		{
			type: 'block',
			blocks: [ 'core/button' ],
			transform: ( attrs ) =>
				createBlock( 'mighty-press/buttons', {}, [
					createBlock(
						'mighty-press/button',
						fromCoreButton( attrs )
					),
				] ),
		},
	],
	to: [
		{
			type: 'block',
			blocks: [ 'core/buttons' ],
			transform: ( attrs, inner = [] ) =>
				createBlock(
					'core/buttons',
					{},
					inner
						.filter(
							( block ) => block.name === 'mighty-press/button'
						)
						.map( ( block ) =>
							createBlock(
								'core/button',
								toCoreButton( block.attributes )
							)
						)
				),
		},
	],
};
