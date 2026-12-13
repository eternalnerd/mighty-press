/**
 * Builds schema/icons.json, the bundled icon set (standard 6.13), from
 * `@wordpress/icons` (GPL-2.0-or-later, like this plugin). Run `npm run icons`
 * after changing ICONS; `npm test` fails if the file is stale.
 */
const fs = require( 'fs' );
const path = require( 'path' );
const { renderToStaticMarkup } = require( 'react-dom/server' );

const OUT = path.join( __dirname, '..', 'schema', 'icons.json' );
const LIBRARY = path.join(
	path.dirname( require.resolve( '@wordpress/icons' ) ),
	'library'
);

// Icon key => @wordpress/icons file name. Keys are the stored attribute value:
// never rename one (content refers to it).
const ICONS = {
	'arrow-right': 'arrow-right',
	'arrow-left': 'arrow-left',
	'arrow-up': 'arrow-up',
	'arrow-down': 'arrow-down',
	'arrow-up-right': 'arrow-up-right',
	'chevron-right': 'chevron-right',
	'chevron-left': 'chevron-left',
	'chevron-down': 'chevron-down',
	'chevron-up': 'chevron-up',
	external: 'external',
	link: 'link',
	download: 'download',
	upload: 'upload',
	check: 'check',
	close: 'close',
	plus: 'plus',
	'plus-circle': 'plus-circle',
	info: 'info',
	help: 'help',
	caution: 'caution',
	error: 'error',
	'star-filled': 'star-filled',
	'star-empty': 'star-empty',
	'star-half': 'star-half',
	'thumbs-up': 'thumbs-up',
	heart: 'reaction',
	home: 'home',
	search: 'search',
	menu: 'menu',
	calendar: 'calendar',
	time: 'time',
	scheduled: 'scheduled',
	envelope: 'envelope',
	send: 'send',
	comment: 'comment',
	people: 'people',
	user: 'post-author',
	'map-marker': 'map-marker',
	globe: 'globe',
	mobile: 'mobile',
	desktop: 'desktop',
	audio: 'audio',
	video: 'video',
	play: 'play',
	pause: 'pause',
	'skip-back': 'skip-back',
	'skip-forward': 'skip-forward',
	playlist: 'playlist',
	megaphone: 'megaphone',
	bell: 'bell',
	image: 'image',
	gallery: 'gallery',
	share: 'share',
	rss: 'rss',
	tag: 'tag',
	cart: 'cart',
	store: 'store',
	payment: 'payment',
	gift: 'gift',
	lock: 'lock',
	shield: 'shield',
	key: 'key',
	cog: 'cog',
	tool: 'tool',
	'chart-bar': 'chart-bar',
	'trending-up': 'trending-up',
	cloud: 'cloud',
	file: 'file',
	page: 'page',
	quote: 'quote',
	tip: 'tip',
	pin: 'pin',
	seen: 'seen',
	connection: 'connection',
	lifesaver: 'lifesaver',
	institution: 'institution',
	shipping: 'shipping',
	pencil: 'pencil',
	trash: 'trash',
	login: 'login',
	'currency-dollar': 'currency-dollar',
	'currency-euro': 'currency-euro',
	'currency-pound': 'currency-pound',
};

function build() {
	const out = {};
	for ( const [ key, file ] of Object.entries( ICONS ) ) {
		const mod = require( path.join( LIBRARY, `${ file }.cjs` ) );
		const element = mod.default || mod;
		const markup = renderToStaticMarkup( element );
		const [ , open, body ] =
			/^<svg([^>]*)>([\s\S]*)<\/svg>$/.exec( markup ) || [];
		const attr = ( name ) =>
			new RegExp( ` ${ name }="([^"]*)"` ).exec( open || '' )?.[ 1 ];
		const icon = {
			viewBox: attr( 'viewBox' ),
			fill: /fill:\s*none/.test( attr( 'style' ) || '' )
				? 'none'
				: attr( 'fill' ) || 'currentColor',
		};
		if ( attr( 'stroke' ) ) {
			icon.stroke = attr( 'stroke' );
			icon.strokeWidth = attr( 'stroke-width' ) || '1.5';
		}
		icon.body = body;
		if (
			! icon.viewBox ||
			! body ||
			/<script|\son\w+=|href/i.test( body )
		) {
			throw new Error( `Icon ${ key }: unexpected markup` );
		}
		out[ key ] = icon;
	}
	return out;
}

const serialize = ( icons ) => JSON.stringify( icons, null, '\t' ) + '\n';

module.exports = { build, serialize, OUT, ICONS };

if ( require.main === module ) {
	fs.writeFileSync( OUT, serialize( build() ) );
	process.stdout.write( `Wrote ${ path.relative( process.cwd(), OUT ) }\n` );
}
