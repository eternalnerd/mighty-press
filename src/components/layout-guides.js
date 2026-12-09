import { __ } from '@wordpress/i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import { PluginMoreMenuItem } from '@wordpress/editor';
import { check } from '@wordpress/icons';
import { store as preferencesStore } from '@wordpress/preferences';
import { wpAtLeast } from '../utils/tokens';

const PREF_SCOPE = 'mighty-press';
const PREF_GUIDES = 'layoutGuides';

/**
 * Whether layout guides are shown in the editor canvas (per user, stored in
 * core/preferences; on by default). Standard 6.5.
 *
 * @return {[boolean, Function]} Value and setter.
 */
export function useLayoutGuides() {
	const value = useSelect(
		( select ) =>
			select( preferencesStore ).get( PREF_SCOPE, PREF_GUIDES ) ?? true,
		[]
	);
	const { set } = useDispatch( preferencesStore );
	return [ value, ( next ) => set( PREF_SCOPE, PREF_GUIDES, next ) ];
}

/**
 * "Layout guides" on/off item in the editor's Options (⋮) menu. WordPress
 * 7.2+ lists plugin items under View › Panels and draws its own check mark;
 * earlier versions list them at the top level and need the check icon.
 */
export function LayoutGuidesMenuItem() {
	const [ guides, setGuides ] = useLayoutGuides();
	const drawsOwnCheck = wpAtLeast( '7.2' );
	return (
		<PluginMoreMenuItem
			icon={ guides && ! drawsOwnCheck ? check : undefined }
			isSelected={ guides }
			role="menuitemcheckbox"
			info={ __(
				'Faint outlines around sections, rows, columns and content blocks.',
				'mighty-press'
			) }
			onClick={ () => setGuides( ! guides ) }
		>
			{ __( 'Layout guides', 'mighty-press' ) }
		</PluginMoreMenuItem>
	);
}
