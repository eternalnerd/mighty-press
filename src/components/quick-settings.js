import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	useBlockEditContext,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { getBlockType } from '@wordpress/blocks';
import { Button, Popover, ToolbarButton } from '@wordpress/components';
import { select as selectStore, useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useState } from '@wordpress/element';
import { store as preferencesStore } from '@wordpress/preferences';
import { closeSmall, pin, cog, drawerRight } from '@wordpress/icons';

const PREF_SCOPE = 'mighty-press';
const PREF_AUTO_OPEN = 'quickSettingsAutoOpen';
// Interface scope of the editor sidebar (post and site editor, WP 6.6+).
const SIDEBAR_SCOPE = 'core';

/**
 * The block's element: inside the editor canvas iframe, or this document when
 * the editor isn't iframed.
 *
 * @param {string} clientId Block clientId.
 * @return {?HTMLElement} Element.
 */
function blockElement( clientId ) {
	const id = `block-${ clientId }`;
	const iframe = document.querySelector( 'iframe[name="editor-canvas"]' );
	return (
		iframe?.contentDocument?.getElementById( id ) ||
		document.getElementById( id )
	);
}

/**
 * Sidebar identifier that shows block settings in the current editor.
 *
 * @return {string} Complementary area identifier.
 */
function blockSidebarId() {
	let isPostEditor = false;
	try {
		isPostEditor = !! selectStore( 'core/edit-post' );
	} catch {
		// Store not registered: not the post editor.
	}
	return isPostEditor ? 'edit-post/block' : 'edit-site/block-inspector';
}

/**
 * Whether quick settings open by themselves when a block is selected
 * (per user, stored in core/preferences; on by default).
 *
 * @return {[boolean, Function]} Value and setter.
 */
export function useQuickSettingsAutoOpen() {
	const value = useSelect(
		( select ) =>
			select( preferencesStore ).get( PREF_SCOPE, PREF_AUTO_OPEN ) ??
			true,
		[]
	);
	const { set } = useDispatch( preferencesStore );
	return [ value, ( next ) => set( PREF_SCOPE, PREF_AUTO_OPEN, next ) ];
}

/**
 * Floating settings panel next to the selected block (standard 6.4).
 * Shows the same tabs as the sidebar, so either can be used.
 *
 * @param {Object}  props
 * @param {Element} props.children Settings (the tab panel).
 */
export function QuickSettings( { children } ) {
	const { clientId, name } = useBlockEditContext();
	const { isSelected, isTyping, sidebarOpen } = useSelect(
		( sel ) => {
			const editor = sel( blockEditorStore );
			return {
				isSelected: editor.isBlockSelected( clientId ),
				isTyping: editor.isTyping(),
				// Any sidebar (settings or a plugin's) means the user chose the sidebar.
				sidebarOpen:
					!! sel( 'core/interface' )?.getActiveComplementaryArea?.(
						SIDEBAR_SCOPE
					),
			};
		},
		[ clientId ]
	);
	const { enableComplementaryArea, disableComplementaryArea } =
		useDispatch( 'core/interface' ) || {};
	const [ autoOpen, setAutoOpen ] = useQuickSettingsAutoOpen();
	const [ isOpen, setIsOpen ] = useState( false );
	const [ anchor, setAnchor ] = useState( null );

	// Selecting the block opens the panel, if the user wants that and isn't
	// using the sidebar; leaving the block closes it.
	useEffect( () => {
		setIsOpen( isSelected && autoOpen && ! sidebarOpen );
		// Only react to selection changes, not to the preference being toggled.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ isSelected ] );

	// Opening the sidebar takes over from the pop-up.
	useEffect( () => {
		if ( sidebarOpen ) {
			setIsOpen( false );
		}
	}, [ sidebarOpen ] );

	const openPopup = () => {
		if ( sidebarOpen ) {
			disableComplementaryArea?.( SIDEBAR_SCOPE );
		}
		setIsOpen( true );
	};
	const openSidebar = () => {
		setIsOpen( false );
		enableComplementaryArea?.( SIDEBAR_SCOPE, blockSidebarId() );
	};

	useEffect( () => {
		setAnchor( isOpen ? blockElement( clientId ) : null );
	}, [ isOpen, clientId ] );

	const title = getBlockType( name )?.title || __( 'Block', 'mighty-press' );

	return (
		<>
			<BlockControls group="other">
				<ToolbarButton
					icon={ cog }
					label={ __( 'Quick settings', 'mighty-press' ) }
					isPressed={ isOpen }
					onClick={ () =>
						isOpen ? setIsOpen( false ) : openPopup()
					}
				/>
			</BlockControls>
			{ isOpen && isSelected && anchor && ! isTyping && (
				<Popover
					className="mighty-press-quick-settings"
					anchor={ anchor }
					placement="right-start"
					offset={ 16 }
					shift
					resize
					focusOnMount={ false }
					// Stay open while the block is edited; close with the button or Escape.
					onFocusOutside={ () => {} }
					onClose={ () => setIsOpen( false ) }
				>
					<div
						className="mighty-press-quick-settings__panel"
						role="dialog"
						aria-label={ title }
					>
						<div className="mighty-press-quick-settings__header">
							<span className="mighty-press-quick-settings__title">
								{ title }
							</span>
							<Button
								size="small"
								icon={ pin }
								label={
									autoOpen
										? __(
												'Opens when a block is selected. Click to open only from the toolbar.',
												'mighty-press'
											)
										: __(
												'Opens only from the toolbar. Click to open when a block is selected.',
												'mighty-press'
											)
								}
								isPressed={ autoOpen }
								onClick={ () => setAutoOpen( ! autoOpen ) }
							/>
							<Button
								size="small"
								icon={ drawerRight }
								label={ __(
									'Open in sidebar',
									'mighty-press'
								) }
								onClick={ openSidebar }
							/>
							<Button
								size="small"
								icon={ closeSmall }
								label={ __( 'Close', 'mighty-press' ) }
								onClick={ () => setIsOpen( false ) }
							/>
						</div>
						<div className="mighty-press-quick-settings__body">
							{ children }
						</div>
					</div>
				</Popover>
			) }
		</>
	);
}
