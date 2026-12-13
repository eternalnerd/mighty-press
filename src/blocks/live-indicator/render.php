<?php
/**
 * Live indicator front-end markup (standard 6.14).
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_kind  = Render::tag( $attributes['indicator'] ?? '', array( 'dot', 'bars' ), 'dot' );
$mighty_press_label = trim( wp_strip_all_tags( (string) ( $attributes['label'] ?? '' ) ) );
$mighty_press_class = 'is-indicator-' . $mighty_press_kind . ( empty( $attributes['animate'] ) ? '' : ' is-animated' );

printf(
	'<div %1$s><span class="mighty-press-live-indicator__signal" aria-hidden="true">%2$s</span>%3$s</div>',
	Render::wrapper( 'live-indicator', $attributes, array( 'class' => $mighty_press_class ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	'bars' === $mighty_press_kind ? str_repeat( '<span></span>', 4 ) : '<span></span>', // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Static markup.
	'' === $mighty_press_label ? '' : '<span class="mighty-press-live-indicator__label">' . esc_html( $mighty_press_label ) . '</span>' // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped here.
);
