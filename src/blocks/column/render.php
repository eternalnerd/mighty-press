<?php
/**
 * Column block front-end markup.
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML.
 */

use MightyPress\Blocks\Render;

printf(
	'<div %1$s>%2$s</div>',
	Render::wrapper( 'column', $attributes, array( 'class' => Render::background_classes( $attributes ) ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
