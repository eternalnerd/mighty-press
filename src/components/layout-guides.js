import { __ } from '@wordpress/i18n';
import { useDispatch, useSelect } from '@wordpress/data';
import { PluginMoreMenuItem } from '@wordpress/editor';
import { check } from '@wordpress/icons';
import { store as preferencesStore } from '@wordpress/preferences';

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
 * "Layout guides" on/off item in the editor's Options (⋮) menu.
 */
export function LayoutGuidesMenuItem() {
	const [ guides, setGuides ] = useLayoutGuides();
	return (
		<PluginMoreMenuItem
			icon={ guides ? check : undefined }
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
