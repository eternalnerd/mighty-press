/**
 * Add-on build: the `@wordpress/scripts` defaults plus the MightyPress mapping.
 * A real add-on copies scripts/webpack-addon.cjs next to this file and
 * requires './webpack-addon.cjs'.
 */
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );
const { withMightyPress } = require( '../../scripts/webpack-addon.cjs' );

module.exports = withMightyPress( defaultConfig );
