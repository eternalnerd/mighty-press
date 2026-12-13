import { getBlockType } from '@wordpress/blocks';
import { useEffect } from '@wordpress/element';
import { useLayoutGuides } from './layout-guides';

const LAYOUT = '.mighty-press-section, .mighty-press-row, .mighty-press-column';
const OVERLAY_ID = 'mighty-press-guide-overlay';

/**
 * Rectangles a box's padding occupies (top, right, bottom, left bands).
 *
 * @param {DOMRect}             rect  Border box.
 * @param {CSSStyleDeclaration} style Computed style.
 * @return {Array<Object>} Rectangles { x, y, w, h }.
 */
export function paddingBands( rect, style ) {
	const [ t, r, b, l ] = [ 'Top', 'Right', 'Bottom', 'Left' ].map(
		( side ) =>
			( parseFloat( style[ `padding${ side }` ] ) || 0 ) +
			( parseFloat( style[ `border${ side }Width` ] ) || 0 )
	);
	return [
		{ x: rect.left, y: rect.top, w: rect.width, h: t },
		{ x: rect.right - r, y: rect.top + t, w: r, h: rect.height - t - b },
		{ x: rect.left, y: rect.bottom - b, w: rect.width, h: b },
		{ x: rect.left, y: rect.top + t, w: l, h: rect.height - t - b },
	].filter( ( band ) => band.w > 0.5 && band.h > 0.5 );
}

/**
 * Gaps between neighbouring children: side by side (column gap) or stacked
 * (row gap, across the parent's content width).
 *
 * @param {DOMRect[]} rects Child border boxes, in order.
 * @return {Array<Object>} Rectangles { x, y, w, h }.
 */
export function gapRects( rects ) {
	const out = [];
	for ( let i = 1; i < rects.length; i++ ) {
		const a = rects[ i - 1 ];
		const b = rects[ i ];
		const sameLine = b.top < a.bottom && a.top < b.bottom;
		if ( sameLine && b.left > a.right ) {
			const top = Math.min( a.top, b.top );
			out.push( {
				x: a.right,
				y: top,
				w: b.left - a.right,
				h: Math.max( a.bottom, b.bottom ) - top,
			} );
		} else if ( ! sameLine && b.top > a.bottom ) {
			const left = Math.min( a.left, b.left );
			out.push( {
				x: left,
				y: a.bottom,
				w: Math.max( a.right, b.right ) - left,
				h: b.top - a.bottom,
			} );
		}
	}
	return out.filter( ( gap ) => gap.w > 0.5 && gap.h > 0.5 );
}

/**
 * Draw the overlay for one layout box in its document.
 *
 * @param {HTMLElement|null} el Hovered layout box, or null to clear.
 */
function draw( el ) {
	const doc = el?.ownerDocument;
	document
		.querySelectorAll( 'iframe[name="editor-canvas"]' )
		.forEach( ( frame ) =>
			frame.contentDocument?.getElementById( OVERLAY_ID )?.remove()
		);
	document.getElementById( OVERLAY_ID )?.remove();
	if ( ! el || ! doc ) {
		return;
	}
	const view = doc.defaultView;
	const layer = doc.createElement( 'div' );
	layer.id = OVERLAY_ID;
	layer.setAttribute( 'aria-hidden', 'true' );
	const add = ( { x, y, w, h }, kind, text ) => {
		const node = doc.createElement( 'div' );
		node.className = `mighty-press-guide-overlay__${ kind }`;
		Object.assign( node.style, {
			left: `${ x }px`,
			top: `${ y }px`,
			width: `${ w }px`,
			height: `${ h }px`,
		} );
		if ( text ) {
			node.textContent = text;
		}
		layer.append( node );
	};
	const rect = el.getBoundingClientRect();
	paddingBands( rect, view.getComputedStyle( el ) ).forEach( ( band ) =>
		add( band, 'padding' )
	);
	const inner = el.querySelector( ':scope > .mighty-press-section__inner' );
	if ( inner ) {
		paddingBands(
			inner.getBoundingClientRect(),
			view.getComputedStyle( inner )
		).forEach( ( band ) => add( band, 'padding' ) );
	}
	if ( el.matches( '.mighty-press-row' ) ) {
		const children = Array.from(
			el.querySelectorAll( ':scope > .mighty-press-column' )
		).map( ( child ) => child.getBoundingClientRect() );
		gapRects( children ).forEach( ( gap ) => add( gap, 'gap' ) );
	}
	const name = el.closest( '[data-type]' )?.dataset.type;
	const title = getBlockType( name )?.title || name || '';
	add(
		{ x: rect.left, y: Math.max( rect.top - 18, 0 ), w: 0, h: 0 },
		'label',
		`${ title } ${ Math.round( rect.width ) } × ${ Math.round(
			rect.height
		) }`
	);
	doc.body.append( layer );
}

/**
 * Hover overlay for layout guides (standard 6.5): shades the hovered
 * section, row or column's padding and the row's gaps, and labels the box
 * with its block name and size. Editor only, only while guides are on.
 */
export function LayoutHoverOverlay() {
	const [ guides ] = useLayoutGuides();
	useEffect( () => {
		if ( ! guides ) {
			return;
		}
		let current = null;
		let frame = 0;
		const redraw = () => {
			window.cancelAnimationFrame( frame );
			frame = window.requestAnimationFrame( () => draw( current ) );
		};
		const onOver = ( event ) => {
			const box =
				event.target
					?.closest?.( LAYOUT )
					?.closest( '.has-mighty-press-guides' ) || null;
			if ( box !== current ) {
				current = box;
				redraw();
			}
		};
		const onLeave = () => {
			current = null;
			redraw();
		};
		const docs = new Set();
		const bind = () => {
			const targets = [
				document,
				...Array.from(
					document.querySelectorAll( 'iframe[name="editor-canvas"]' )
				)
					.map( ( f ) => f.contentDocument )
					.filter( Boolean ),
			];
			targets.forEach( ( doc ) => {
				if ( docs.has( doc ) ) {
					return;
				}
				docs.add( doc );
				doc.addEventListener( 'mouseover', onOver );
				doc.documentElement.addEventListener( 'mouseleave', onLeave );
				doc.addEventListener( 'scroll', redraw, true );
			} );
		};
		bind();
		const onLoad = ( event ) => {
			if ( event.target?.name === 'editor-canvas' ) {
				bind();
			}
		};
		document.addEventListener( 'load', onLoad, true );
		return () => {
			document.removeEventListener( 'load', onLoad, true );
			docs.forEach( ( doc ) => {
				doc.removeEventListener( 'mouseover', onOver );
				doc.documentElement?.removeEventListener(
					'mouseleave',
					onLeave
				);
				doc.removeEventListener( 'scroll', redraw, true );
			} );
			window.cancelAnimationFrame( frame );
			draw( null );
		};
	}, [ guides ] );
	return null;
}
