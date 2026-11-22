<?php
/**
 * Advanced Text front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_wrapper = Render::wrapper(
	'text',
	$attributes,
	array( 'class' => Render::text_style_class( $attributes['typography']['preset'] ?? '', 'body' ) )
);

printf(
	'<p %1$s>%2$s</p>',
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses_post( $attributes['content'] ?? '' )
);
