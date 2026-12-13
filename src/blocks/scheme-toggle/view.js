/**
 * Dark mode toggle: a pressed button means dark colors are on.
 */
function init() {
	const scheme = window.mightyPressScheme;
	const buttons = document.querySelectorAll(
		'[data-mighty-press-scheme-toggle]'
	);
	if ( ! scheme || ! buttons.length ) {
		return;
	}
	const sync = () => {
		const dark = scheme.get() === 'dark';
		buttons.forEach( ( button ) =>
			button.setAttribute( 'aria-pressed', dark ? 'true' : 'false' )
		);
	};
	buttons.forEach( ( button ) =>
		button.addEventListener( 'click', () => scheme.toggle() )
	);
	document.addEventListener( 'mighty-press-scheme', sync );
	window
		.matchMedia( '(prefers-color-scheme: dark)' )
		.addEventListener( 'change', sync );
	sync();
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
