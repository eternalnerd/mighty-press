const wpConfig = require( '@wordpress/scripts/config/eslint.config.cjs' );

module.exports = [
	...wpConfig,
	{
		ignores: [ 'build/**', 'vendor/**', 'node_modules/**' ],
	},
	{
		rules: {
			// @wordpress/* packages are WordPress globals at runtime (externals), not npm deps.
			'import/no-unresolved': [ 'error', { ignore: [ '^@wordpress/' ] } ],
			'import/no-extraneous-dependencies': 'off',
			'jsdoc/reject-function-type': 'off',
			'jsdoc/reject-any-type': 'off',
		},
	},
	{
		files: [ 'tests/js/**' ],
		rules: {
			// Tests use the built-in node:test runner.
			'vitest/no-import-node-test': 'off',
		},
	},
];
