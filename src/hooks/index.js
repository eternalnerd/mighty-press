import { useSelect, useDispatch, select } from '@wordpress/data';
import { useEffect, useMemo, useRef } from '@wordpress/element';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { generate, validId } from '../css/generator';

/**
 * Current editor preview device ("desktop" | "tablet" | "mobile") and a setter.
 *
 * @return {[string, Function]} Device and setter.
 */
export function useDevice() {
	const device = useSelect(
		( sel ) => sel( 'core/editor' )?.getDeviceType?.() || 'Desktop',
		[]
	);
	const { setDeviceType } = useDispatch( 'core/editor' ) || {};
	return [
		device.toLowerCase(),
		( next ) =>
			setDeviceType?.( next.charAt( 0 ).toUpperCase() + next.slice( 1 ) ),
	];
}

// uniqueId => clientId of the block that owns it in this editor session.
const owners = new Map();

const newId = ( clientId ) =>
	clientId
		.replace( /[^a-z0-9]/gi, '' )
		.slice( 0, 8 )
		.toLowerCase();

/**
 * Give each block a stable uniqueId; regenerate it for copies (design standard 3.2).
 *
 * @param {Object}   props               Block edit props.
 * @param {string}   props.clientId      Client id.
 * @param {Object}   props.attributes    Attributes.
 * @param {Function} props.setAttributes Setter.
 */
export function useUniqueId( { clientId, attributes, setAttributes } ) {
	const { uniqueId } = attributes;
	useEffect( () => {
		const owner = uniqueId ? owners.get( uniqueId ) : undefined;
		const taken =
			owner &&
			owner !== clientId &&
			select( blockEditorStore ).getBlock( owner );
		if ( ! validId( uniqueId ) || taken ) {
			const id = newId( clientId );
			owners.set( id, clientId );
			setAttributes( { uniqueId: id } );
			return;
		}
		owners.set( uniqueId, clientId );
	}, [ clientId, uniqueId ] ); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * Generate the block's instance CSS and keep it in a <style> in the editor
 * document's <head> (inside the iframe). Returns a ref for the block wrapper.
 *
 * @param {Object} map        Style map.
 * @param {Object} attributes Block attributes.
 * @param {string} clientId   Block client id.
 * @return {Object} Ref to pass to useBlockProps.
 */
export function useInstanceCss( map, attributes, clientId ) {
	const ref = useRef();
	const css = useMemo(
		() =>
			generate(
				map,
				attributes,
				attributes.uniqueId,
				attributes.customCss
			),
		[ map, attributes ]
	);

	useEffect( () => {
		const doc = ref.current?.ownerDocument;
		if ( ! doc ) {
			return;
		}
		const id = `mighty-press-css-${ clientId }`;
		let style = doc.getElementById( id );
		if ( ! style ) {
			style = doc.createElement( 'style' );
			style.id = id;
			doc.head.appendChild( style );
		}
		style.textContent = css;
	}, [ css, clientId ] );

	useEffect(
		() => () =>
			ref.current?.ownerDocument
				?.getElementById( `mighty-press-css-${ clientId }` )
				?.remove(),
		[ clientId ]
	);

	return ref;
}
