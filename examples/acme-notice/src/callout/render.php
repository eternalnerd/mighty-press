<?php
/**
 * Callout front-end markup.
 *
 * @package AcmeNotice
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks.
 * @var WP_Block $block      Block instance.
 */

defined( 'ABSPATH' ) || exit;

printf(
	'<div %1$s>%2$s<div class="acme-callout__body">%3$s</div></div>',
	mighty_press_block_wrapper( $block, $attributes, array( 'role' => 'note' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	'' === (string) ( $attributes['title'] ?? '' ) ? '' : '<p class="acme-callout__title">' . wp_kses_post( $attributes['title'] ) . '</p>',
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
