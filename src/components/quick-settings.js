import { __ } from '@wordpress/i18n';
import {
	BlockControls,
	useBlockEditContext,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import { getBlockType } from '@wordpress/blocks';
import { Button, Popover, ToolbarButton } from '@wordpress/components';
import { select as selectStore, useDispatch, useSelect } from '@wordpress/data';
import { useEffect, useRef, useState } from '@wordpress/element';
import { store as preferencesStore } from '@wordpress/preferences';
import {
	arrowLeft,
	arrowRight,
	closeSmall,
	pin,
	cog,
	drawerRight,
} from '@wordpress/icons';
import { isMightyBlock } from '../utils/blocks';

const PREF_SCOPE = 'mighty-press';
const PREF_AUTO_OPEN = 'quickSettingsAutoOpen';
const PREF_SIDE = 'quickSettingsSide';
// A block at least this share of the canvas width counts as full width: the
// pop-up then anchors to its content box instead of the outer edge.
const FULL_WIDTH = 0.9;
// Interface scope of the editor sidebar (post and site editor, WP 6.6+).
const SIDEBAR_SCOPE = 'core';

/**
 * Editor-wide state shared by every block's pop-up (one editor per page).
 *
 * - closedArea: sidebar the pop-up closed to make room, reopened when the
 *   selection moves to a block without a pop-up (or to nothing).
 * - preferSidebar: the user opened the sidebar while a block with a pop-up
 *   was selected, so the pop-up stops opening by itself until the cog is
 *   used or the sidebar is closed.
 */
const session = { closedArea: null, preferSidebar: false };

const activeArea = () =>
	selectStore( 'core/interface' )?.getActiveComplementaryArea?.(
		SIDEBAR_SCOPE
	) || null;

const autoOpenPref = () =>
	selectStore( preferencesStore ).get( PREF_SCOPE, PREF_AUTO_OPEN ) ?? true;

/**
 * Close the sidebar to make room for the pop-up, remembering which one it was.
 *
 * @param {Function} disable disableComplementaryArea action.
 */
function closeSidebarForPopup( disable ) {
	const area = activeArea();
	if ( ! area ) {
		return;
	}
	session.closedArea = session.closedArea || area;
	disable?.( SIDEBAR_SCOPE );
}

/**
 * After the selection settles, give back the sidebar the pop-up closed, unless
 * the newly selected block shows its own pop-up.
 *
 * @param {Function} enable enableComplementaryArea action.
 */
function restoreSidebarSoon( enable ) {
	if ( ! session.closedArea ) {
		return;
	}
	setTimeout( () => {
		const block = selectStore( blockEditorStore ).getSelectedBlock();
		const popupShown =
			isMightyBlock( block?.name ) &&
			autoOpenPref() &&
			! session.preferSidebar;
		if ( popupShown || ! session.closedArea ) {
			return;
		}
		const area = session.closedArea;
		session.closedArea = null;
		if ( ! activeArea() ) {
			enable?.( SIDEBAR_SCOPE, area );
		}
	}, 0 );
}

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
 * Where the pop-up attaches: the block, or for a full-width block with an
 * inner content box (Section), that box, so the pop-up stays on screen
 * instead of covering the block's right edge.
 *
 * @param {HTMLElement} element Block element.
 * @return {HTMLElement} Anchor element.
 */
export function popupAnchor( element ) {
	const view = element?.ownerDocument?.defaultView;
	if ( ! view ) {
		return element;
	}
	const inner = element.querySelector( ':scope > [class$="__inner"]' );
	const wide =
		element.getBoundingClientRect().width >=
		view.document.documentElement.clientWidth * FULL_WIDTH;
	return wide && inner ? inner : element;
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
	const side = useSelect(
		( sel ) =>
			sel( preferencesStore ).get( PREF_SCOPE, PREF_SIDE ) === 'left'
				? 'left'
				: 'right',
		[]
	);
	const { set: setPref } = useDispatch( preferencesStore );
	// Dragged distance from where the pop-up was placed; reset per opening.
	const [ drag, setDrag ] = useState( { x: 0, y: 0 } );
	const panelRef = useRef();

	// Selecting the block opens the panel (closing the sidebar to make room),
	// unless the user turned auto-open off or chose the sidebar; leaving the
	// block closes it and gives the sidebar back.
	useEffect( () => {
		if ( ! isSelected ) {
			setIsOpen( false );
			restoreSidebarSoon( enableComplementaryArea );
			return;
		}
		if ( ! autoOpen || session.preferSidebar ) {
			setIsOpen( false );
			return;
		}
		closeSidebarForPopup( disableComplementaryArea );
		setIsOpen( true );
		// Only react to selection changes, not to the preference being toggled.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ isSelected ] );

	// A removed block can't report its deselection: check on unmount too.
	useEffect(
		() => () => restoreSidebarSoon( enableComplementaryArea ),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[]
	);

	// The user opening a sidebar takes over from the pop-up; closing it hands
	// back to the pop-up. Only transitions count, not the state on mount.
	// Unselected blocks update lazily, so `sidebarOpen` can be stale when the
	// block is selected again (the effect above may just have closed the
	// sidebar): compare the store's current state instead.
	const wasSidebarOpen = useRef( sidebarOpen );
	useEffect( () => {
		const open = !! activeArea();
		if ( open === wasSidebarOpen.current ) {
			return;
		}
		wasSidebarOpen.current = open;
		if ( open ) {
			setIsOpen( false );
			session.closedArea = null;
			if ( isSelected ) {
				session.preferSidebar = true;
			}
		} else {
			session.preferSidebar = false;
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ sidebarOpen ] );

	const openPopup = () => {
		session.preferSidebar = false;
		closeSidebarForPopup( disableComplementaryArea );
		setIsOpen( true );
	};
	const openSidebar = () => {
		setIsOpen( false );
		session.closedArea = null;
		session.preferSidebar = true;
		enableComplementaryArea?.( SIDEBAR_SCOPE, blockSidebarId() );
	};

	useEffect( () => {
		setAnchor( isOpen ? popupAnchor( blockElement( clientId ) ) : null );
		setDrag( { x: 0, y: 0 } );
	}, [ isOpen, clientId ] );

	// Move the whole pop-up box (its content element), not just the panel,
	// which the box would clip.
	useEffect( () => {
		const box = panelRef.current?.closest( '.components-popover__content' );
		if ( box ) {
			box.style.translate =
				drag.x || drag.y ? `${ drag.x }px ${ drag.y }px` : '';
		}
	}, [ drag, isOpen, anchor ] );

	const startDrag = ( event ) => {
		if ( event.button !== 0 || event.target.closest( 'button' ) ) {
			return;
		}
		event.preventDefault();
		const start = { x: event.clientX - drag.x, y: event.clientY - drag.y };
		const doc = event.currentTarget.ownerDocument;
		const move = ( e ) =>
			setDrag( { x: e.clientX - start.x, y: e.clientY - start.y } );
		const end = () => {
			doc.removeEventListener( 'pointermove', move );
			doc.removeEventListener( 'pointerup', end );
		};
		doc.addEventListener( 'pointermove', move );
		doc.addEventListener( 'pointerup', end );
	};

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
					placement={ `${ side }-start` }
					offset={ 16 }
					shift
					resize
					focusOnMount={ false }
					// Stay open while the block is edited; close with the button or Escape.
					onFocusOutside={ () => {} }
					onClose={ () => setIsOpen( false ) }
				>
					<div
						ref={ panelRef }
						className="mighty-press-quick-settings__panel"
						role="dialog"
						aria-label={ title }
					>
						{ /* Drag the header to move the pop-up; double-click puts it back. */ }
						<div
							className="mighty-press-quick-settings__header"
							onPointerDown={ startDrag }
							onDoubleClick={ () => setDrag( { x: 0, y: 0 } ) }
						>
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
								icon={
									side === 'right' ? arrowLeft : arrowRight
								}
								label={
									side === 'right'
										? __(
												'Show on the left of blocks',
												'mighty-press'
											)
										: __(
												'Show on the right of blocks',
												'mighty-press'
											)
								}
								onClick={ () => {
									setDrag( { x: 0, y: 0 } );
									setPref(
										PREF_SCOPE,
										PREF_SIDE,
										side === 'right' ? 'left' : 'right'
									);
								} }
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
