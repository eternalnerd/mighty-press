import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import * as blockEditor from '@wordpress/block-editor';
import { Popover, ToolbarButton } from '@wordpress/components';
import { link as linkIcon } from '@wordpress/icons';

const { BlockControls } = blockEditor;
// Stable name in newer WordPress; the experimental one back to 6.6.
const LinkControl =
	blockEditor.LinkControl || blockEditor.__experimentalLinkControl;

/**
 * A Link button in the block toolbar that opens core's link popover.
 *
 * @param {Object}   props
 * @param {string}   props.url           Link URL.
 * @param {boolean}  props.opensInNewTab Opens in a new tab.
 * @param {Function} props.onChange      Called with { url, opensInNewTab }.
 */
export function LinkToolbar( { url, opensInNewTab, onChange } ) {
	const [ anchor, setAnchor ] = useState( null );
	const [ open, setOpen ] = useState( false );
	return (
		<BlockControls group="block">
			<ToolbarButton
				ref={ setAnchor }
				icon={ linkIcon }
				label={ __( 'Link', 'mighty-press' ) }
				isPressed={ !! url }
				onClick={ () => setOpen( ! open ) }
			/>
			{ open && LinkControl && (
				<Popover
					anchor={ anchor }
					placement="bottom"
					onClose={ () => setOpen( false ) }
					focusOnMount="firstElement"
				>
					<LinkControl
						value={ { url, opensInNewTab } }
						onChange={ ( next ) =>
							onChange( {
								url: next.url || '',
								opensInNewTab: !! next.opensInNewTab,
							} )
						}
						onRemove={ () => {
							onChange( { url: '', opensInNewTab: false } );
							setOpen( false );
						} }
						forceIsEditingLink={ ! url }
					/>
				</Popover>
			) }
		</BlockControls>
	);
}
