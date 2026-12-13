import { __ } from '@wordpress/i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import { PluginMoreMenuItem } from '@wordpress/editor';
import { useEffect } from '@wordpress/element';
import { check } from '@wordpress/icons';
import { store as preferencesStore } from '@wordpress/preferences';
import { wpAtLeast } from '../utils/tokens';

const PREF_SCOPE = 'mighty-press';
const PREF_DARK = 'darkPreview';
// Same attribute the front end's head script sets (Compiler::SCHEME_ATTR).
const SCHEME_ATTR = 'data-mighty-press-scheme';

/**
 * Set or clear the scheme attribute on every editor canvas iframe.
 *
 * @param {boolean} dark Preview the dark scheme.
 */
function applyScheme( dark ) {
	document
		.querySelectorAll( 'iframe[name="editor-canvas"]' )
		.forEach( ( frame ) => {
			const root = frame.contentDocument?.documentElement;
			if ( ! root ) {
				return;
			}
			if ( dark ) {
				root.setAttribute( SCHEME_ATTR, 'dark' );
			} else {
				root.removeAttribute( SCHEME_ATTR );
			}
		} );
}

/**
 * "Preview dark colors" item in the editor's Options (⋮) menu (standard
 * 6.5): shows the canvas in the dark scheme while editing. Per user, off by
 * default; only offered when the site has dark colors.
 */
export function DarkPreviewMenuItem() {
	const dark = useSelect(
		( select ) =>
			!! select( preferencesStore ).get( PREF_SCOPE, PREF_DARK ),
		[]
	);
	const { set } = useDispatch( preferencesStore );
	const enabled = !! window.mightyPress?.hasDarkMode;

	useEffect( () => {
		if ( ! enabled ) {
			return;
		}
		const sync = () => applyScheme( dark );
		sync();
		// The canvas iframe is recreated (device preview, template mode) and
		// its document replaced on load: re-apply each time.
		const onLoad = ( event ) => {
			if ( event.target?.name === 'editor-canvas' ) {
				sync();
			}
		};
		document.addEventListener( 'load', onLoad, true );
		const observer = new window.MutationObserver( sync );
		observer.observe( document.body, { childList: true, subtree: true } );
		return () => {
			document.removeEventListener( 'load', onLoad, true );
			observer.disconnect();
			applyScheme( false );
		};
	}, [ dark, enabled ] );

	if ( ! enabled ) {
		return null;
	}
	return (
		<PluginMoreMenuItem
			icon={ dark && ! wpAtLeast( '7.2' ) ? check : undefined }
			isSelected={ dark }
			role="menuitemcheckbox"
			info={ __(
				'Show the dark color scheme while editing. Visitors are not affected.',
				'mighty-press'
			) }
			onClick={ () => set( PREF_SCOPE, PREF_DARK, ! dark ) }
		>
			{ __( 'Preview dark colors', 'mighty-press' ) }
		</PluginMoreMenuItem>
	);
}
