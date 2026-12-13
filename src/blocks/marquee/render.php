<?php
/**
 * Marquee front-end markup (standard 6.14): the items twice in a row, the
 * copy hidden from screen readers, moved by a CSS animation. Under reduced
 * motion the copy is hidden and the items wrap and stay still.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;

$mighty_press_items = array_values(
	array_filter(
		array_map(
			static fn( $item ) => is_string( $item ) ? trim( wp_strip_all_tags( $item ) ) : '',
			(array) ( $attributes['items'] ?? array() )
		),
		'strlen'
	)
);
if ( ! $mighty_press_items ) {
	return;
}

$mighty_press_separator = Render::tag( $attributes['separator'] ?? '', array( 'dot', 'star', 'line', 'none' ), 'dot' );
$mighty_press_sep_html  = '';
if ( 'star' === $mighty_press_separator ) {
	$mighty_press_sep_html = Icons::svg( 'star-filled' );
} elseif ( 'none' !== $mighty_press_separator ) {
	$mighty_press_sep_html = '<span class="mighty-press-marquee__mark"></span>';
}
$mighty_press_group = '';
foreach ( $mighty_press_items as $mighty_press_item ) {
	$mighty_press_group .= '<li class="mighty-press-marquee__item">' . esc_html( $mighty_press_item ) . '</li>';
	if ( '' !== $mighty_press_sep_html ) {
		$mighty_press_group .= '<li class="mighty-press-marquee__separator" aria-hidden="true">' . $mighty_press_sep_html . '</li>';
	}
}

$mighty_press_classes = array(
	'is-direction-' . Render::tag( $attributes['direction'] ?? '', array( 'left', 'right' ), 'left' ),
	'is-separator-' . $mighty_press_separator,
);
if ( ! empty( $attributes['pauseOnHover'] ) ) {
	$mighty_press_classes[] = 'is-pause-on-hover';
}

printf(
	'<div %1$s><div class="mighty-press-marquee__track"><ul class="mighty-press-marquee__group">%2$s</ul><ul class="mighty-press-marquee__group" aria-hidden="true">%2$s</ul></div></div>',
	Render::wrapper( 'marquee', $attributes, array( 'class' => implode( ' ', $mighty_press_classes ) ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_group // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above; separators are bundled SVG.
);
