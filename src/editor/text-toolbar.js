/**
 * Selection toolbar for MightyPress text (standard 6.6): highlight some words
 * in a heading or text block to bold, italicize, underline, strike, color or
 * resize just those words. Colors and sizes come from the token scales or a
 * custom value.
 */
import { __ } from '@wordpress/i18n';
import { useBlockEditContext } from '@wordpress/block-editor';
import { Button, Popover } from '@wordpress/components';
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
} from '@wordpress/icons';
import {
	TokenColorPicker,
	TokenSizeControl,
} from '../components/token-controls';

export const COLOR_FORMAT = 'mighty-press/color';
export const SIZE_FORMAT = 'mighty-press/size';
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
	const custom = attributes?.style?.match( /color:\s*([^;]+)/ )?.[ 1 ];
	return custom ? { custom: custom.trim() } : undefined;
}

/**
 * Format attributes for a picked color. Tokens are stored as variables so
 * the text follows later palette changes.
 *
 * @param {Object} next { token } | { custom }.
 * @return {Object} Format attributes.
 */
function colorAttributes( next ) {
	if ( next?.token ) {
		const key = next.token.replace( /^color\./, '' );
		return {
			style: `color: var(--mighty-press-color-${ key });`,
			color: key,
		};
	}
	return { style: `color: ${ next.custom };` };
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

function SelectionToolbar( { value, onChange, contentRef, activeAttributes } ) {
	const { name } = useBlockEditContext();
	const anchor = useAnchor( {
		editableContentElement: contentRef.current,
		settings: colorSettings,
	} );
	const hasSelection = value.start !== undefined && value.start !== value.end;
	if ( ! hasSelection || ! name?.startsWith( 'mighty-press/' ) ) {
		return null;
	}
	const available = TOGGLES.filter(
		( item ) => !! select( 'core/rich-text' ).getFormatType( item.type )
	);
	const current = colorValue( activeAttributes );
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

registerFormatType( COLOR_FORMAT, {
	...colorSettings,
	edit: SelectionToolbar,
} );
