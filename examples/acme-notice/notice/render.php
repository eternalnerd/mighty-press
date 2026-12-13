<?php
/**
 * Notice front-end markup.
 *
 * @package AcmeNotice
 *
 * @var array    $attributes Block attributes.
 * @var WP_Block $block      Block instance.
 */

defined( 'ABSPATH' ) || exit;

printf(
	'<div %1$s><p>%2$s</p></div>',
	mighty_press_block_wrapper( $block, $attributes, array( 'role' => 'note' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses_post( $attributes['message'] ?? '' )
);
