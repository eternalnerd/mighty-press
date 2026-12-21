/**
 * Slide editor extras (standard 6.14): the slide's position in its groups,
 * an optional end date, and a new slide opened from a slider's "Add slide to
 * group" joins that group. (WordPress shows no Order field for
 * non-hierarchical post types, so it lives here.)
 */
import { __ } from '@wordpress/i18n';
import { registerPlugin } from '@wordpress/plugins';
import { useDispatch, useSelect } from '@wordpress/data';
import { useEffect } from '@wordpress/element';
import { useEntityProp } from '@wordpress/core-data';
import {
	PluginDocumentSettingPanel,
	store as editorStore,
} from '@wordpress/editor';
import { TextControl } from '@wordpress/components';
import { getQueryArg } from '@wordpress/url';

const POST_TYPE = 'mighty_press_slide';
const TAXONOMY = 'mighty_press_slide_group';
const GROUPS_FIELD = 'mighty-press-slide-groups';
const UNTIL_META = 'mighty_press_slide_until';

// Only in the slide editor: elsewhere nothing here may load slide data.
function SlideSettings() {
	const postType = useSelect(
		( select ) => select( editorStore ).getCurrentPostType(),
		[]
	);
	return postType === POST_TYPE ? <SlidePanel /> : null;
}

function SlidePanel() {
	const { postId, isNew, order } = useSelect( ( select ) => {
		const editor = select( editorStore );
		return {
			postId: editor.getCurrentPostId(),
			isNew: editor.isCleanNewPost(),
			order: editor.getEditedPostAttribute( 'menu_order' ),
		};
	}, [] );
	const { editPost } = useDispatch( editorStore );
	const [ meta, setMeta ] = useEntityProp(
		'postType',
		POST_TYPE,
		'meta',
		postId
	);

	// "Add slide to group" opens post-new.php?…&mighty_press_slide_group=ID.
	useEffect( () => {
		const group = Number(
			getQueryArg( window.location.href, TAXONOMY ) || 0
		);
		if ( isNew && group > 0 ) {
			editPost( { [ GROUPS_FIELD ]: [ group ] } );
		}
		// Only once, when the new slide opens.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	if ( ! meta ) {
		return null;
	}
	return (
		<PluginDocumentSettingPanel
			name="mighty-press-slide-settings"
			title={ __( 'Slide settings', 'mighty-press' ) }
			className="mighty-press-slide-settings"
		>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="number"
				label={ __( 'Order', 'mighty-press' ) }
				help={ __(
					'Lower numbers show first. Slides with the same number: newest first.',
					'mighty-press'
				) }
				value={ String( order ?? 0 ) }
				onChange={ ( value ) =>
					editPost( { menu_order: parseInt( value, 10 ) || 0 } )
				}
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				type="datetime-local"
				label={ __( 'Show until', 'mighty-press' ) }
				help={ __(
					'Sliders stop showing this slide after this moment (site time). Empty: no end. A future publish date sets the start.',
					'mighty-press'
				) }
				value={ String( meta[ UNTIL_META ] || '' ).replace( ' ', 'T' ) }
				onChange={ ( value ) =>
					setMeta( {
						...meta,
						[ UNTIL_META ]: value ? value.replace( 'T', ' ' ) : '',
					} )
				}
			/>
		</PluginDocumentSettingPanel>
	);
}

registerPlugin( 'mighty-press-slides', { render: SlideSettings } );
