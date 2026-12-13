<?php
/**
 * One slide.
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML.
 */

use MightyPress\Blocks\Render;

$mighty_press_wrapper = Render::wrapper(
	'slide',
	$attributes,
	array(
		'role'                 => 'group',
		'aria-roledescription' => __( 'slide', 'mighty-press' ),
	)
);

printf(
	'<div %1$s>%2$s</div>',
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
