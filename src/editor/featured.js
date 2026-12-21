/**
 * "Featured" toggle in the post sidebar for post types without sticky posts
 * (standard 6.11). Query Loops pick these up with More filters → Featured only.
 */
import { __ } from '@wordpress/i18n';
import { registerPlugin } from '@wordpress/plugins';
import { useSelect } from '@wordpress/data';
import { useEntityProp } from '@wordpress/core-data';
import { PluginPostStatusInfo, store as editorStore } from '@wordpress/editor';
import { ToggleControl } from '@wordpress/components';
import { FEATURED_META } from './query-loop';

function FeaturedToggle() {
	const { postType, postId } = useSelect( ( select ) => {
		const editor = select( editorStore );
		return {
			postType: editor.getCurrentPostType(),
			postId: editor.getCurrentPostId(),
		};
	}, [] );
	const [ meta, setMeta ] = useEntityProp(
		'postType',
		postType,
		'meta',
		postId
	);
	// Posts have core's Sticky setting; templates and patterns have no use for it.
	if (
		! meta ||
		! ( FEATURED_META in meta ) ||
		[
			'post',
			'wp_template',
			'wp_template_part',
			'wp_block',
			'mighty_press_slide',
		].includes( postType )
	) {
		return null;
	}
	return (
		<PluginPostStatusInfo>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Featured', 'mighty-press' ) }
				help={ __(
					'Query Loops with "Featured only" show this.',
					'mighty-press'
				) }
				checked={ !! meta[ FEATURED_META ] }
				onChange={ ( on ) =>
					setMeta( { ...meta, [ FEATURED_META ]: on } )
				}
			/>
		</PluginPostStatusInfo>
	);
}

registerPlugin( 'mighty-press-featured', { render: FeaturedToggle } );
