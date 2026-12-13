<?php
/**
 * Icon List front-end markup.
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML (list items).
 */

use MightyPress\Blocks\Render;

$mighty_press_preset = $attributes['typography']['preset'] ?? '';

printf(
	'<ul %1$s>%2$s</ul>',
	Render::wrapper( 'icon-list', $attributes, array( 'class' => is_string( $mighty_press_preset ) && '' !== $mighty_press_preset ? Render::text_style_class( $mighty_press_preset, '' ) : '' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
