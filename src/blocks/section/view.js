/**
 * Sticky and overlay sections get `is-stuck` once the page has scrolled and
 * they are pinned, so "when stuck" colors can apply (standard 6.14).
 */
let sections = [];

function update() {
	for ( const section of sections ) {
		const { position } = window.getComputedStyle( section );
		const pinned = position === 'sticky' || position === 'fixed';
		section.classList.toggle( 'is-stuck', pinned && window.scrollY > 0 );
	}
}

function init() {
	sections = [ ...document.querySelectorAll( '[data-mighty-press-sticky]' ) ];
	if ( ! sections.length ) {
		return;
	}
	let frame = 0;
	const schedule = () => {
		window.cancelAnimationFrame( frame );
		frame = window.requestAnimationFrame( update );
	};
	window.addEventListener( 'scroll', schedule, { passive: true } );
	window.addEventListener( 'resize', schedule );
	update();
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
