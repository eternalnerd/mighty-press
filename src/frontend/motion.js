/**
 * Entrance animations (standard 6.16): reveal `.has-entrance` blocks as they
 * scroll into view. CSS hides them only while scripting is on and the visitor
 * has not asked for reduced motion, so without this script nothing is hidden.
 */

/**
 * Show one block.
 *
 * @param {HTMLElement} el The block.
 */
function reveal( el ) {
	el.classList.add( 'is-visible' );
	// Once in, drop the delay so hover effects react at once.
	window.setTimeout(
		() => el.classList.add( 'is-entered' ),
		1500 +
			( parseFloat(
				window
					.getComputedStyle( el )
					.getPropertyValue( '--mighty-press-entrance-delay' )
			) || 0 )
	);
}

function init() {
	const items = document.querySelectorAll( '.has-entrance:not(.is-visible)' );
	if ( ! ( 'IntersectionObserver' in window ) ) {
		items.forEach( reveal );
		return;
	}
	const observer = new window.IntersectionObserver(
		( entries ) => {
			for ( const entry of entries ) {
				if ( entry.isIntersecting ) {
					reveal( entry.target );
					observer.unobserve( entry.target );
				}
			}
		},
		{ rootMargin: '0px 0px -10% 0px' }
	);
	items.forEach( ( el ) => observer.observe( el ) );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
