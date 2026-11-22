<?php
/**
 * Advanced Heading front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_level = min( max( (int) ( $attributes['level'] ?? 2 ), 1 ), 6 );

$mighty_press_wrapper = Render::wrapper(
	'heading',
	$attributes,
	array( 'class' => Render::text_style_class( $attributes['typography']['preset'] ?? '', 'h' . $mighty_press_level ) )
);

printf(
	'<h%1$d %2$s>%3$s</h%1$d>',
	(int) $mighty_press_level,
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses_post( $attributes['content'] ?? '' )
);
