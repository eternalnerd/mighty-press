/**
 * Slides from a slide group (standard 6.14): the group list, its showing
 * slides as blocks for a read-only preview, and admin links.
 */
import { __ } from '@wordpress/i18n';
import { useSelect } from '@wordpress/data';
import { useMemo } from '@wordpress/element';
import { parse } from '@wordpress/blocks';
import { store as coreStore } from '@wordpress/core-data';
import { date } from '@wordpress/date';
import { addQueryArgs } from '@wordpress/url';
import { ExternalLink, SelectControl } from '@wordpress/components';

export const POST_TYPE = 'mighty_press_slide';
export const TAXONOMY = 'mighty_press_slide_group';
const UNTIL_META = 'mighty_press_slide_until';
// Twin of Slides::MAX.
const MAX = 50;

/** Admin URLs (relative: the editors all live in wp-admin). */
export const adminUrl = {
	newSlide: ( group ) =>
		addQueryArgs( 'post-new.php', {
			post_type: POST_TYPE,
			[ TAXONOMY ]: group,
		} ),
	editSlide: ( id ) =>
		addQueryArgs( 'post.php', { post: id, action: 'edit' } ),
	slides: ( slug ) =>
		addQueryArgs( 'edit.php', {
			post_type: POST_TYPE,
			...( slug ? { taxonomy: TAXONOMY, term: slug } : {} ),
		} ),
	groups: () =>
		addQueryArgs( 'edit-tags.php', {
			taxonomy: TAXONOMY,
			post_type: POST_TYPE,
		} ),
};

/**
 * Whether a slide shows now: no end date, or one not yet passed. Pure.
 *
 * @param {Object} post Slide post (REST).
 * @param {string} now  Site time, "Y-m-d H:i".
 */
export const isShowing = ( post, now ) => {
	const until = String( post?.meta?.[ UNTIL_META ] || '' );
	return ! until || until >= now;
};

/**
 * Same order as the front end: Order field, then newest first. Pure.
 *
 * @param {Object} a Slide post.
 * @param {Object} b Slide post.
 */
export const bySlideOrder = ( a, b ) =>
	( a.menu_order || 0 ) - ( b.menu_order || 0 ) ||
	String( b.date ).localeCompare( String( a.date ) );

/**
 * Groups, and the chosen group's showing slides as Slide blocks.
 *
 * @param {number}  group   Term ID.
 * @param {boolean} enabled Slider is set to "From a slide group".
 * @return {{groups: ?Object[], group: ?Object, posts: Object[], blocks: Object[], isLoading: boolean}} Data.
 */
export function useSlideGroup( group, enabled ) {
	const { groups, records, isLoading } = useSelect(
		( select ) => {
			if ( ! enabled ) {
				return { groups: null, records: null, isLoading: false };
			}
			const core = select( coreStore );
			const groupQuery = { per_page: 100, context: 'view' };
			const slideQuery = {
				'mighty-press-slide-groups': group,
				status: 'publish',
				per_page: MAX,
				orderby: 'menu_order',
				order: 'asc',
				context: 'edit',
			};
			return {
				groups: core.getEntityRecords(
					'taxonomy',
					TAXONOMY,
					groupQuery
				),
				records: group
					? core.getEntityRecords( 'postType', POST_TYPE, slideQuery )
					: [],
				isLoading:
					group > 0 &&
					! core.hasFinishedResolution( 'getEntityRecords', [
						'postType',
						POST_TYPE,
						slideQuery,
					] ),
			};
		},
		[ group, enabled ]
	);

	// Parsed once per fetch: the preview needs stable blocks (and client IDs).
	const { posts, blocks } = useMemo( () => {
		const now = date( 'Y-m-d H:i' );
		const showing = ( records || [] )
			.filter( ( post ) => isShowing( post, now ) )
			.sort( bySlideOrder );
		const out = { posts: [], blocks: [] };
		showing.forEach( ( post ) => {
			const slide = parse( post.content?.raw || '' ).find(
				( block ) => block.name === 'mighty-press/slide'
			);
			if ( slide ) {
				out.posts.push( post );
				out.blocks.push( slide );
			}
		} );
		return out;
	}, [ records ] );

	return {
		groups,
		group: ( groups || [] ).find( ( term ) => term.id === group ) || null,
		posts,
		blocks,
		isLoading,
	};
}

/**
 * Sidebar settings for the group source.
 *
 * @param {Object}    props
 * @param {?Object[]} props.groups   Slide groups.
 * @param {?Object}   props.group    Chosen group.
 * @param {number}    props.value    Chosen term ID.
 * @param {Function}  props.onChange Called with a term ID.
 */
export function GroupSettings( { groups, group, value, onChange } ) {
	return (
		<>
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Slide group', 'mighty-press' ) }
				value={ String( value || '' ) }
				options={ [
					{
						value: '',
						label: groups
							? __( 'Choose a group', 'mighty-press' )
							: __( 'Loading…', 'mighty-press' ),
					},
					...( groups || [] ).map( ( term ) => ( {
						value: String( term.id ),
						label: term.name,
					} ) ),
				] }
				onChange={ ( next ) => onChange( Number( next ) || 0 ) }
			/>
			<p className="mighty-press-slider-group__links">
				{ group ? (
					<ExternalLink href={ adminUrl.slides( group.slug ) }>
						{ __( 'Edit this group’s slides', 'mighty-press' ) }
					</ExternalLink>
				) : (
					<ExternalLink href={ adminUrl.slides() }>
						{ __( 'All slides', 'mighty-press' ) }
					</ExternalLink>
				) }
				<ExternalLink href={ adminUrl.groups() }>
					{ __( 'Manage slide groups', 'mighty-press' ) }
				</ExternalLink>
			</p>
		</>
	);
}
