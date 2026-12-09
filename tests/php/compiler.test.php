<?php
/**
 * Token compiler checks. Loaded by tests/php/run.php.
 *
 * @package MightyPress
 */

use MightyPress\Tokens\Compiler;

$check( 'fluid: equal sizes are fixed', '1rem', Compiler::fluid( 1, 1 ) );
$check( 'fluid: clamp between 360px and 1280px', 'clamp(2rem, 1.6087rem + 1.7391vw, 3rem)', Compiler::fluid( 2, 3 ) );

$css = Compiler::to_css(
	array(
		'color'      => array( 'primary' => '#123456', 'bad' => 'red;}body{x:y' ),
		'font'       => array( 'body' => "'Inter', sans-serif" ),
		'size'       => array( 'text' => array( 'base' => array( 'min' => 1, 'max' => 1 ) ) ),
		'textStyles' => array(
			'body' => array( 'label' => 'Body', 'family' => 'font.body', 'size' => 'size.text.base', 'transform' => 'none', 'weight' => 'weight.missing' ),
		),
	)
);
$check(
	'to_css: variables, unsafe value dropped, text style class',
	":root{--mighty-press-color-primary:#123456;--mighty-press-font-body:'Inter', sans-serif;--mighty-press-size-text-base:1rem;--mighty-press-text-body-family:var(--mighty-press-font-body);--mighty-press-text-body-size:var(--mighty-press-size-text-base);--mighty-press-text-body-transform:none;}:root .mighty-press-text-body{font-family:var(--mighty-press-text-body-family);font-size:var(--mighty-press-text-body-size);text-transform:var(--mighty-press-text-body-transform);}",
	$css
);

$merged = Compiler::merge(
	array( 'color' => array( 'primary' => '#000', 'text' => '#111' ) ),
	array( 'color' => array( 'primary' => '#f00', 'evil' => '}' ), '$x' => 'y' )
);
$check( 'merge: overrides win, unsafe dropped', array( 'color' => array( 'primary' => '#f00', 'text' => '#111' ) ), $merged );

$base = json_decode( file_get_contents( $root . '/tokens/base.json' ), true );
$full = Compiler::to_css( $base );
$check( 'base.json compiles with all text styles', count( $base['textStyles'] ), substr_count( $full, ':root .mighty-press-text-' ) );
