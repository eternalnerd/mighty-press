/**
 * Webpack helper for MightyPress add-ons built with `@wordpress/scripts`
 * (standard 3.5). Maps `import … from '@mighty-press/editor'` to the shared
 * editor library (`window.mightyPress.editor`) and adds the
 * `mighty-press-editor` script handle to each block's index.asset.php, so
 * add-ons never bundle their own copy.
 *
 * Copy this file into an add-on, then in its webpack.config.js:
 *
 *   const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
 *   const { withMightyPress } = require( './webpack-addon.cjs' );
 *   module.exports = withMightyPress( defaultConfig );
 *
 * The plugin's own build uses it too.
 */
const DependencyExtractionWebpackPlugin = require( '@wordpress/dependency-extraction-webpack-plugin' );

const EDITOR_REQUEST = '@mighty-press/editor';
const EDITOR_GLOBAL = [ 'mightyPress', 'editor' ];
const EDITOR_HANDLE = 'mighty-press-editor';

/**
 * The config with WordPress's dependency extraction swapped for one that
 * also knows the MightyPress editor library.
 *
 * @param {Object} config A `@wordpress/scripts` webpack config.
 * @return {Object} New config.
 */
function withMightyPress( config ) {
	return {
		...config,
		plugins: [
			...config.plugins.filter(
				( plugin ) =>
					! ( plugin instanceof DependencyExtractionWebpackPlugin )
			),
			new DependencyExtractionWebpackPlugin( {
				requestToExternal: ( request ) =>
					request === EDITOR_REQUEST ? EDITOR_GLOBAL : undefined,
				requestToHandle: ( request ) =>
					request === EDITOR_REQUEST ? EDITOR_HANDLE : undefined,
			} ),
		],
	};
}

module.exports = {
	withMightyPress,
	EDITOR_REQUEST,
	EDITOR_GLOBAL,
	EDITOR_HANDLE,
};
