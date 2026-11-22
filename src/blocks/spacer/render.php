<?php
/**
 * Spacer block front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

printf(
	'<div %s></div>',
	Render::wrapper( 'spacer', $attributes, array( 'aria-hidden' => 'true' ) ) // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
);
