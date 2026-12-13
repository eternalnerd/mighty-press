<?php
/**
 * Minimal PHP test runner (no WordPress needed): CSS generator parity fixtures
 * and token compiler checks. Run with `npm run test:php`.
 *
 * @package MightyPress
 */

defined( 'DAY_IN_SECONDS' ) || define( 'DAY_IN_SECONDS', 86400 );

require __DIR__ . '/../../includes/Css/Generator.php';
require __DIR__ . '/../../includes/Tokens/Compiler.php';
require __DIR__ . '/../../includes/Blocks/Block_Styles.php';
require __DIR__ . '/../../includes/Blocks/Render.php';
require __DIR__ . '/../../includes/Blocks/Query_Loop.php';
require __DIR__ . '/../../includes/Blocks/Registry.php';
require __DIR__ . '/../../includes/Blocks/Conditions.php';

use MightyPress\Css\Generator;
use MightyPress\Tokens\Compiler;

$root   = dirname( __DIR__, 2 );
$passed = 0;
$failed = 0;

$check = static function ( string $name, $expected, $actual ) use ( &$passed, &$failed ) {
	if ( $expected === $actual ) {
		++$passed;
		echo "ok   {$name}\n";
		return;
	}
	++$failed;
	echo "FAIL {$name}\n  expected: " . var_export( $expected, true ) . "\n  actual:   " . var_export( $actual, true ) . "\n";
};

foreach ( glob( $root . '/tests/fixtures/css/*.json' ) as $file ) {
	$fixture = json_decode( file_get_contents( $file ), true );
	$map     = json_decode( file_get_contents( $root . '/schema/blocks/' . $fixture['map'] . '.json' ), true );
	$check(
		basename( $file ) . ': ' . $fixture['name'],
		$fixture['expected'],
		Generator::generate( $map, $fixture['attributes'], $fixture['id'], $fixture['customCss'] ?? '' )
	);
}

foreach ( glob( $root . '/tests/php/*.test.php' ) as $file ) {
	require $file;
}

echo "\n{$passed} passed, {$failed} failed\n";
exit( $failed ? 1 : 0 );
