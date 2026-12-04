const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );
const path = require( 'path' );

const defaultEntry =
	typeof defaultConfig.entry === 'function'
		? defaultConfig.entry()
		: defaultConfig.entry;

// Blocks import the shared editor library as '@mighty-press/editor'. It is
// built once (build/editor.js, handle `mighty-press-editor`) and read from
// `window.mightyPress.editor`, so blocks don't each bundle a copy.
const EDITOR_REQUEST = '@mighty-press/editor';

module.exports = {
	...defaultConfig,
	entry: {
		...defaultEntry,
		editor: {
			import: path.resolve( __dirname, 'src/editor/index.js' ),
			library: {
				name: [ 'mightyPress', 'editor' ],
				type: 'window',
			},
		},
		global: path.resolve( __dirname, 'src/styles/global.scss' ),
		'editor-canvas': path.resolve(
			__dirname,
			'src/styles/editor-canvas.scss'
		),
		'editor-ui': path.resolve( __dirname, 'src/styles/editor-ui.scss' ),
	},
	plugins: [
		...defaultConfig.plugins.filter(
			( plugin ) =>
				! ( plugin instanceof DependencyExtractionWebpackPlugin )
		),
		new DependencyExtractionWebpackPlugin( {
			requestToExternal: ( request ) =>
				request === EDITOR_REQUEST
					? [ 'mightyPress', 'editor' ]
					: undefined,
			requestToHandle: ( request ) =>
				request === EDITOR_REQUEST ? 'mighty-press-editor' : undefined,
		} ),
	],
};
