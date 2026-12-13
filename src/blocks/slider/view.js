/**
 * Slider: arrows, dots, autoplay with a pause button. Autoplay stops while
 * the slider is hovered or focused, and never starts under reduced motion.
 */

/**
 * Wire up one slider.
 *
 * @param {HTMLElement} root The block element.
 */
function setup( root ) {
	const track = root.querySelector( ':scope > .mighty-press-slider__track' );
	const slides = [ ...track.children ];
	if ( ! slides.length ) {
		return;
	}
	const dots = [ ...root.querySelectorAll( '.mighty-press-slider__dot' ) ];
	const prev = root.querySelector( '.mighty-press-slider__prev' );
	const next = root.querySelector( '.mighty-press-slider__next' );
	const pause = root.querySelector( '.mighty-press-slider__pause' );
	const loop = root.dataset.loop === '1';
	const delay = Number( root.dataset.autoplay ) * 1000;
	const reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );

	slides.forEach( ( slide, i ) =>
		slide.setAttribute( 'aria-label', `${ i + 1 } / ${ slides.length }` )
	);

	const current = () => {
		const left = track.scrollLeft;
		let best = 0;
		slides.forEach( ( slide, i ) => {
			if (
				Math.abs( slide.offsetLeft - track.offsetLeft - left ) <
				Math.abs( slides[ best ].offsetLeft - track.offsetLeft - left )
			) {
				best = i;
			}
		} );
		return best;
	};
	const atEnd = () =>
		track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
	const go = ( index ) => {
		const last = slides.length - 1;
		let to = index;
		if ( to > last || ( to > current() && atEnd() ) ) {
			to = loop ? 0 : last;
		} else if ( to < 0 ) {
			to = loop ? last : 0;
		}
		track.scrollTo( {
			left: slides[ to ].offsetLeft - track.offsetLeft,
			behavior: reduced.matches ? 'auto' : 'smooth',
		} );
	};
	const update = () => {
		const index = current();
		dots.forEach( ( dot, i ) =>
			dot.setAttribute( 'aria-current', i === index ? 'true' : 'false' )
		);
		if ( ! loop ) {
			if ( prev ) {
				prev.disabled = index === 0;
			}
			if ( next ) {
				next.disabled = atEnd();
			}
		}
	};

	prev?.addEventListener( 'click', () => go( current() - 1 ) );
	next?.addEventListener( 'click', () => go( current() + 1 ) );
	dots.forEach( ( dot, i ) =>
		dot.addEventListener( 'click', () => go( i ) )
	);
	let frame = 0;
	track.addEventListener( 'scroll', () => {
		window.cancelAnimationFrame( frame );
		frame = window.requestAnimationFrame( update );
	} );
	track.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'ArrowRight' ) {
			event.preventDefault();
			go( current() + 1 );
		} else if ( event.key === 'ArrowLeft' ) {
			event.preventDefault();
			go( current() - 1 );
		}
	} );

	// Autoplay.
	let timer = 0;
	let paused = reduced.matches;
	let hovering = false;
	const schedule = () => {
		window.clearInterval( timer );
		if ( delay && ! paused && ! hovering ) {
			timer = window.setInterval( () => go( current() + 1 ), delay );
		}
	};
	if ( pause ) {
		const sync = () => {
			pause.setAttribute( 'aria-pressed', paused ? 'true' : 'false' );
			pause.classList.toggle( 'is-paused', paused );
		};
		pause.addEventListener( 'click', () => {
			paused = ! paused;
			sync();
			schedule();
		} );
		sync();
	}
	const hold = ( on ) => () => {
		hovering = on;
		schedule();
	};
	root.addEventListener( 'mouseenter', hold( true ) );
	root.addEventListener( 'mouseleave', hold( false ) );
	root.addEventListener( 'focusin', hold( true ) );
	root.addEventListener( 'focusout', hold( false ) );

	update();
	schedule();
	root.classList.add( 'is-ready' );
}

function init() {
	document
		.querySelectorAll( '[data-mighty-press-slider]:not(.is-ready)' )
		.forEach( setup );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
