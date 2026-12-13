<?php
/**
 * Icon List Item front-end markup.
 *
 * @package MightyPress
 *
 * @var array    $attributes Block attributes.
 * @var WP_Block $block      Block instance (context: the list's icon).
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;

$mighty_press_icon = (string) ( $attributes['icon'] ?? '' );
if ( '' === $mighty_press_icon ) {
	$mighty_press_icon = (string) ( $block->context['mighty-press/icon'] ?? 'check' );
}

printf(
	'<li %1$s>%2$s<span class="mighty-press-icon-list-item__text">%3$s</span></li>',
	Render::wrapper( 'icon-list-item', $attributes ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	Icons::svg( $mighty_press_icon ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG.
	wp_kses_post( $attributes['text'] ?? '' )
);
