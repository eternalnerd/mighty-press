/**
 * Tabs: WAI-ARIA tabs pattern (arrow keys, Home, End), a #panel-id in the URL
 * opens that tab. Without this script every panel stays visible.
 */
/**
 * Wire up one Tabs block.
 *
 * @param {HTMLElement} root The block element.
 */
function setup( root ) {
	const tabs = [
		...root.querySelectorAll(
			':scope > .mighty-press-tabs__list > [role="tab"]'
		),
	];
	const panels = tabs.map( ( tab ) =>
		root.ownerDocument.getElementById( tab.getAttribute( 'aria-controls' ) )
	);
	const vertical = () =>
		window.getComputedStyle( root ).flexDirection.startsWith( 'row' );
	const select = ( index, focus ) => {
		tabs.forEach( ( tab, i ) => {
			const active = i === index;
			tab.setAttribute( 'aria-selected', active ? 'true' : 'false' );
			tab.tabIndex = active ? 0 : -1;
			if ( panels[ i ] ) {
				panels[ i ].hidden = ! active;
			}
		} );
		if ( focus ) {
			tabs[ index ].focus();
		}
	};
	tabs.forEach( ( tab, i ) => {
		tab.addEventListener( 'click', () => select( i, false ) );
		tab.addEventListener( 'keydown', ( event ) => {
			const next = vertical() ? 'ArrowDown' : 'ArrowRight';
			const prev = vertical() ? 'ArrowUp' : 'ArrowLeft';
			let to = null;
			if ( event.key === next ) {
				to = ( i + 1 ) % tabs.length;
			} else if ( event.key === prev ) {
				to = ( i - 1 + tabs.length ) % tabs.length;
			} else if ( event.key === 'Home' ) {
				to = 0;
			} else if ( event.key === 'End' ) {
				to = tabs.length - 1;
			}
			if ( to !== null ) {
				event.preventDefault();
				select( to, true );
			}
		} );
	} );
	const hash = window.location.hash.slice( 1 );
	const fromHash = panels.findIndex(
		( panel ) => panel && panel.id === hash
	);
	select( fromHash > 0 ? fromHash : 0, false );
	root.classList.add( 'is-ready' );
}

function init() {
	document
		.querySelectorAll( '[data-mighty-press-tabs]:not(.is-ready)' )
		.forEach( setup );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
