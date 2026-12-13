const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );
const { withMightyPress, EDITOR_GLOBAL } = require( './scripts/webpack-addon.cjs' );

const defaultEntry =
	typeof defaultConfig.entry === 'function'
		? defaultConfig.entry()
		: defaultConfig.entry;

// Blocks import the shared editor library as '@mighty-press/editor'. It is
// built once (build/editor.js, handle `mighty-press-editor`) and read from
// `window.mightyPress.editor`, so blocks don't each bundle a copy. Add-ons
// map it the same way with scripts/webpack-addon.cjs.
module.exports = withMightyPress( {
	...defaultConfig,
	entry: {
		...defaultEntry,
		editor: {
			import: path.resolve( __dirname, 'src/editor/index.js' ),
			library: {
				name: EDITOR_GLOBAL,
				type: 'window',
			},
		},
		global: path.resolve( __dirname, 'src/styles/global.scss' ),
		motion: path.resolve( __dirname, 'src/frontend/motion.js' ),
		'editor-canvas': path.resolve(
			__dirname,
			'src/styles/editor-canvas.scss'
		),
		'editor-ui': path.resolve( __dirname, 'src/styles/editor-ui.scss' ),
	},
} );
