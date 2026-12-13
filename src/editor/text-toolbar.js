/**
 * Selection toolbar for MightyPress text (standard 6.6): highlight some words
 * in a heading or text block to bold, italicize, underline, strike, color,
 * highlight, resize or link just those words. Colors and sizes come from the
 * token scales or a custom value.
 */
import { __ } from '@wordpress/i18n';
import { useBlockEditContext } from '@wordpress/block-editor';
import { useEffect, useState } from '@wordpress/element';
import {
	Button,
	CheckboxControl,
	Popover,
	TextControl,
} from '@wordpress/components';
import { select } from '@wordpress/data';
import {
	applyFormat,
	getActiveFormat,
	registerFormatType,
	removeFormat,
	toggleFormat,
	useAnchor,
} from '@wordpress/rich-text';
import {
	formatBold,
	formatItalic,
	formatStrikethrough,
	formatUnderline,
	link as linkIcon,
	linkOff,
} from '@wordpress/icons';
import {
	TokenColorPicker,
	TokenSizeControl,
} from '../components/token-controls';
import { isMightyBlock } from '../utils/blocks';

export const COLOR_FORMAT = 'mighty-press/color';
export const SIZE_FORMAT = 'mighty-press/size';
export const HIGHLIGHT_FORMAT = 'mighty-press/highlight';
const LINK_FORMAT = 'core/link';
const UNDERLINE_FORMAT = 'core/underline';
const UNDERLINE_STYLE = 'text-decoration: underline;';

const colorSettings = {
	name: COLOR_FORMAT,
	title: __( 'Text color', 'mighty-press' ),
	tagName: 'span',
	className: 'mighty-press-color',
	attributes: { style: 'style', color: 'data-color' },
};

const sizeSettings = {
	name: SIZE_FORMAT,
	title: __( 'Text size', 'mighty-press' ),
	tagName: 'span',
	className: 'mighty-press-size',
	attributes: { style: 'style', size: 'data-size' },
};

const highlightSettings = {
	name: HIGHLIGHT_FORMAT,
	title: __( 'Highlight', 'mighty-press' ),
	tagName: 'mark',
	className: 'mighty-press-highlight',
	attributes: { style: 'style', color: 'data-color' },
};

const TOGGLES = [
	{
		type: 'core/bold',
		icon: formatBold,
		label: __( 'Bold', 'mighty-press' ),
	},
	{
		type: 'core/italic',
		icon: formatItalic,
		label: __( 'Italic', 'mighty-press' ),
	},
	{
		type: UNDERLINE_FORMAT,
		icon: formatUnderline,
		label: __( 'Underline', 'mighty-press' ),
		attributes: { style: UNDERLINE_STYLE },
	},
	{
		type: 'core/strikethrough',
		icon: formatStrikethrough,
		label: __( 'Strikethrough', 'mighty-press' ),
	},
];

/**
 * Current color of the selection as a TokenColorPicker value.
 *
 * @param {Object} attributes Active color format attributes.
 * @return {Object|undefined} { token } | { custom }.
 */
function colorValue( attributes ) {
	if ( attributes?.color ) {
		return { token: `color.${ attributes.color }` };
	}
	const custom = attributes?.style?.match(
		/(?:^|;\s*)(?:background-)?color:\s*([^;]+)/
	)?.[ 1 ];
	return custom ? { custom: custom.trim() } : undefined;
}

/**
 * Format attributes for a picked color. Tokens are stored as variables so
 * the text follows later palette changes.
 *
 * @param {Object} next     { token } | { custom }.
 * @param {string} property CSS property: color or background-color.
 * @return {Object} Format attributes.
 */
function colorAttributes( next, property = 'color' ) {
	if ( next?.token ) {
		const key = next.token.replace( /^color\./, '' );
		return {
			style: `${ property }: var(--mighty-press-color-${ key });`,
			color: key,
		};
	}
	return { style: `${ property }: ${ next.custom };` };
}

/**
 * Current size of the selection as a TokenSizeControl value.
 *
 * @param {Object} attributes Active size format attributes.
 * @return {Object|undefined} { token } | { custom }.
 */
function sizeValue( attributes ) {
	if ( attributes?.size ) {
		return { token: `size.text.${ attributes.size }` };
	}
	const custom = attributes?.style?.match( /font-size:\s*([^;]+)/ )?.[ 1 ];
	return custom ? { custom: custom.trim() } : undefined;
}

/**
 * Format attributes for a picked size, as a token variable when possible.
 *
 * @param {Object} next { token } | { custom }.
 * @return {Object} Format attributes.
 */
function sizeAttributes( next ) {
	if ( next?.token ) {
		const key = next.token.replace( /^size\.text\./, '' );
		return {
			style: `font-size: var(--mighty-press-size-text-${ key });`,
			size: key,
		};
	}
	return { style: `font-size: ${ next.custom };` };
}

/**
 * URL field for the selected words: applies or removes core/link.
 *
 * @param {Object}   props
 * @param {Object}   props.value    Rich text value.
 * @param {Function} props.onChange Rich text change handler.
 */
function LinkRow( { value, onChange } ) {
	const active = getActiveFormat( value, LINK_FORMAT )?.attributes;
	const [ url, setUrl ] = useState( active?.url || '' );
	const [ newTab, setNewTab ] = useState( active?.target === '_blank' );
	useEffect( () => {
		setUrl( active?.url || '' );
		setNewTab( active?.target === '_blank' );
	}, [ active?.url, active?.target ] );
	const apply = () => {
		const href = url.trim();
		if ( ! href ) {
			onChange( removeFormat( value, LINK_FORMAT ) );
			return;
		}
		onChange(
			applyFormat( value, {
				type: LINK_FORMAT,
				attributes: {
					url: href,
					type: 'URL',
					...( newTab
						? { target: '_blank', rel: 'noreferrer noopener' }
						: {} ),
				},
			} )
		);
	};
	return (
		<div className="mighty-press-text-toolbar__link">
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				hideLabelFromVision
				label={ __( 'Link URL', 'mighty-press' ) }
				placeholder={ __(
					'Paste a link and press Enter',
					'mighty-press'
				) }
				type="url"
				value={ url }
				onChange={ setUrl }
				onKeyDown={ ( event ) => {
					if ( event.key === 'Enter' ) {
						event.preventDefault();
						apply();
					}
				} }
			/>
			<Button
				size="compact"
				icon={ linkIcon }
				label={ __( 'Apply link', 'mighty-press' ) }
				onClick={ apply }
			/>
			<Button
				size="compact"
				icon={ linkOff }
				label={ __( 'Remove link', 'mighty-press' ) }
				disabled={ ! active }
				onClick={ () => onChange( removeFormat( value, LINK_FORMAT ) ) }
			/>
			<CheckboxControl
				__nextHasNoMarginBottom
				label={ __( 'New tab', 'mighty-press' ) }
				checked={ newTab }
				onChange={ setNewTab }
			/>
		</div>
	);
}

function SelectionToolbar( { value, onChange, contentRef, activeAttributes } ) {
	const { name } = useBlockEditContext();
	const anchor = useAnchor( {
		editableContentElement: contentRef.current,
		settings: colorSettings,
	} );
	const hasSelection = value.start !== undefined && value.start !== value.end;
	if ( ! hasSelection || ! isMightyBlock( name ) ) {
		return null;
	}
	const available = TOGGLES.filter(
		( item ) => !! select( 'core/rich-text' ).getFormatType( item.type )
	);
	const current = colorValue( activeAttributes );
	const currentHighlight = colorValue(
		getActiveFormat( value, HIGHLIGHT_FORMAT )?.attributes
	);
	const currentSize = sizeValue(
		getActiveFormat( value, SIZE_FORMAT )?.attributes
	);
	const setSize = ( next ) =>
		onChange(
			next
				? applyFormat( value, {
						type: SIZE_FORMAT,
						attributes: sizeAttributes( next ),
					} )
				: removeFormat( value, SIZE_FORMAT )
		);

	return (
		<Popover
			className="mighty-press-text-toolbar"
			anchor={ anchor }
			// Below: the block toolbar already sits above the text.
			placement="bottom-start"
			offset={ 10 }
			shift
			flip
			focusOnMount={ false }
			// Keep the selection: the toolbar never takes focus from the text.
			onFocusOutside={ () => {} }
		>
			<div
				className="mighty-press-text-toolbar__panel"
				role="toolbar"
				aria-label={ __( 'Format selected text', 'mighty-press' ) }
			>
				<div className="mighty-press-text-toolbar__row">
					<div className="mighty-press-text-toolbar__toggles">
						{ available.map( ( item ) => (
							<Button
								size="compact"
								key={ item.type }
								icon={ item.icon }
								label={ item.label }
								isPressed={
									!! getActiveFormat( value, item.type )
								}
								onClick={ () =>
									onChange(
										toggleFormat( value, {
											type: item.type,
											attributes: item.attributes,
										} )
									)
								}
							/>
						) ) }
					</div>
					<Button
						size="small"
						variant="tertiary"
						onClick={ () =>
							onChange(
								[
									COLOR_FORMAT,
									HIGHLIGHT_FORMAT,
									SIZE_FORMAT,
									...TOGGLES.map( ( t ) => t.type ),
								]
									.filter( ( type ) =>
										getActiveFormat( value, type )
									)
									.reduce(
										( next, type ) =>
											removeFormat(
												next,
												type,
												value.start,
												value.end
											),
										value
									)
							)
						}
					>
						{ __( 'Clear', 'mighty-press' ) }
					</Button>
				</div>
				<div className="mighty-press-text-toolbar__colors">
					<TokenColorPicker
						alpha={ false }
						value={ current }
						onChange={ ( next ) =>
							onChange(
								applyFormat( value, {
									type: COLOR_FORMAT,
									attributes: colorAttributes( next ),
								} )
							)
						}
					/>
					<Button
						size="small"
						variant="tertiary"
						disabled={ ! current }
						onClick={ () =>
							onChange( removeFormat( value, COLOR_FORMAT ) )
						}
					>
						{ __( 'Default color', 'mighty-press' ) }
					</Button>
				</div>
				<div className="mighty-press-text-toolbar__colors">
					<span className="mighty-press-text-toolbar__label">
						{ __( 'Highlight', 'mighty-press' ) }
					</span>
					<TokenColorPicker
						value={ currentHighlight }
						onChange={ ( next ) =>
							onChange(
								applyFormat( value, {
									type: HIGHLIGHT_FORMAT,
									attributes: colorAttributes(
										next,
										'background-color'
									),
								} )
							)
						}
					/>
					<Button
						size="small"
						variant="tertiary"
						disabled={ ! currentHighlight }
						onClick={ () =>
							onChange( removeFormat( value, HIGHLIGHT_FORMAT ) )
						}
					>
						{ __( 'No highlight', 'mighty-press' ) }
					</Button>
				</div>
				<LinkRow value={ value } onChange={ onChange } />
				<div className="mighty-press-text-toolbar__sizes">
					<TokenSizeControl
						category="size.text"
						value={ currentSize }
						onChange={ setSize }
					/>
					<Button
						size="small"
						variant="tertiary"
						disabled={ ! currentSize }
						onClick={ () => setSize( undefined ) }
					>
						{ __( 'Default size', 'mighty-press' ) }
					</Button>
				</div>
			</div>
		</Popover>
	);
}

registerFormatType( SIZE_FORMAT, { ...sizeSettings, edit: () => null } );

registerFormatType( HIGHLIGHT_FORMAT, {
	...highlightSettings,
	edit: () => null,
} );

registerFormatType( COLOR_FORMAT, {
	...colorSettings,
	edit: SelectionToolbar,
} );
