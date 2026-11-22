const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const path = require( 'path' );

const defaultEntry =
	typeof defaultConfig.entry === 'function'
		? defaultConfig.entry()
		: defaultConfig.entry;

module.exports = {
	...defaultConfig,
	entry: {
		...defaultEntry,
		global: path.resolve( __dirname, 'src/styles/global.scss' ),
		'editor-canvas': path.resolve( __dirname, 'src/styles/editor-canvas.scss' ),
		'editor-ui': path.resolve( __dirname, 'src/styles/editor-ui.scss' ),
	},
};
