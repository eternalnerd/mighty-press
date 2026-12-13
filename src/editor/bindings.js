/**
 * The Site and Post binding sources in the editor (standard 6.9, 6.11).
 * Site values come from Bindings::site_fields() through
 * window.mightyPress.siteFields; Post values from the core data store.
 * Both are read-only here.
 */
import { __ } from '@wordpress/i18n';
import { registerBlockBindingsSource } from '@wordpress/blocks';
import { dateI18n, getSettings as getDateSettings } from '@wordpress/date';

const fields = () => window.mightyPress?.siteFields || {};

if ( registerBlockBindingsSource ) {
	registerBlockBindingsSource( {
		name: 'mighty-press/site',
		label: __( 'Site', 'mighty-press' ),
		getValues( { bindings } ) {
			const values = {};
			for ( const [ attribute, binding ] of Object.entries( bindings ) ) {
				const key = binding.args?.key;
				values[ attribute ] = fields()[ key ]?.value ?? key;
			}
			return values;
		},
		canUserEditValue: () => false,
		getFieldsList: () =>
			Object.entries( fields() ).map( ( [ key, field ] ) => ( {
				label: field.label,
				args: { key },
				type: 'string',
			} ) ),
	} );
}

/** Twin of Query_Loop::POST_FIELDS. */
export const POST_FIELDS = {
	title: __( 'Title', 'mighty-press' ),
	excerpt: __( 'Excerpt', 'mighty-press' ),
	date: __( 'Date', 'mighty-press' ),
	link: __( 'Link', 'mighty-press' ),
	author: __( 'Author', 'mighty-press' ),
	image: __( 'Featured image URL', 'mighty-press' ),
};

const text = ( value ) => {
	const raw =
		value && typeof value === 'object'
			? ( value.rendered ?? value.raw ?? '' )
			: ( value ?? '' );
	const el = document.createElement( 'div' );
	el.innerHTML = String( raw );
	return el.textContent.trim();
};

/**
 * One Post field for the editor canvas, from the core data store.
 *
 * @param {Function} select  Registry select.
 * @param {Object}   context Block context (postId, postType).
 * @param {string}   field   POST_FIELDS key.
 * @return {string|undefined} Value, or undefined while loading.
 */
function postValue( select, context, field ) {
	const { postId, postType } = context || {};
	if ( ! postId || ! postType ) {
		return undefined;
	}
	const core = select( 'core' );
	const post = core.getEditedEntityRecord( 'postType', postType, postId );
	if ( ! post ) {
		return undefined;
	}
	switch ( field ) {
		case 'title':
			return text( post.title );
		case 'excerpt':
			return text( post.excerpt );
		case 'date':
			return post.date
				? dateI18n( getDateSettings().formats.date, post.date )
				: undefined;
		case 'link':
			return post.link;
		case 'author':
			return post.author ? core.getUser( post.author )?.name : undefined;
		case 'image':
			return post.featured_media
				? core.getMedia( post.featured_media )?.source_url
				: '';
	}
	return undefined;
}

if ( registerBlockBindingsSource ) {
	registerBlockBindingsSource( {
		name: 'mighty-press/post',
		label: __( 'Post', 'mighty-press' ),
		usesContext: [ 'postId', 'postType' ],
		getValues( { select, context, bindings } ) {
			const values = {};
			for ( const [ attribute, binding ] of Object.entries( bindings ) ) {
				const field = binding.args?.field;
				values[ attribute ] =
					postValue( select, context, field ) ??
					POST_FIELDS[ field ] ??
					field;
			}
			return values;
		},
		canUserEditValue: () => false,
		getFieldsList: () =>
			Object.entries( POST_FIELDS ).map( ( [ field, label ] ) => ( {
				label,
				args: { field },
				type: 'string',
			} ) ),
	} );
}
