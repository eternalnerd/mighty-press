<?php
/**
 * Progress / goal meter front-end markup (standard 6.14).
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_max     = (float) ( $attributes['max'] ?? 100 );
$mighty_press_max     = $mighty_press_max > 0 ? $mighty_press_max : 100;
$mighty_press_value   = max( 0, (float) ( $attributes['value'] ?? 0 ) );
$mighty_press_percent = min( 100, round( $mighty_press_value / $mighty_press_max * 100, 2 ) );
$mighty_press_label   = trim( (string) ( $attributes['label'] ?? '' ) );
$mighty_press_format  = Render::tag( $attributes['format'] ?? '', array( 'percent', 'value', 'none' ), 'percent' );
$mighty_press_number  = static fn( float $n ): string => number_format_i18n( $n, floor( $n ) === $n ? 0 : 2 );
$mighty_press_shown   = '';
if ( 'percent' === $mighty_press_format ) {
	$mighty_press_shown = $mighty_press_number( (float) round( $mighty_press_percent ) ) . '%';
} elseif ( 'value' === $mighty_press_format ) {
	$mighty_press_shown = (string) ( $attributes['prefix'] ?? '' ) . $mighty_press_number( $mighty_press_value ) . (string) ( $attributes['suffix'] ?? '' ) . ' / ' . (string) ( $attributes['prefix'] ?? '' ) . $mighty_press_number( $mighty_press_max ) . (string) ( $attributes['suffix'] ?? '' );
}
$mighty_press_header = '';
if ( '' !== $mighty_press_label || '' !== $mighty_press_shown ) {
	$mighty_press_header = sprintf(
		'<div class="mighty-press-progress__header"><span class="mighty-press-progress__label">%1$s</span><span class="mighty-press-progress__value">%2$s</span></div>',
		esc_html( $mighty_press_label ),
		esc_html( $mighty_press_shown )
	);
}

printf(
	'<div %1$s>%2$s<div class="mighty-press-progress__track" role="progressbar" aria-valuemin="0" aria-valuemax="%3$s" aria-valuenow="%4$s"%5$s%6$s><div class="mighty-press-progress__bar" style="width:%7$s%%"></div></div></div>',
	Render::wrapper( 'progress', $attributes, array( 'class' => empty( $attributes['animate'] ) ? '' : 'is-animated' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_header, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
	esc_attr( (string) $mighty_press_max ),
	esc_attr( (string) min( $mighty_press_value, $mighty_press_max ) ),
	'' === $mighty_press_label ? '' : ' aria-label="' . esc_attr( $mighty_press_label ) . '"',
	'' === $mighty_press_shown ? '' : ' aria-valuetext="' . esc_attr( $mighty_press_shown ) . '"',
	esc_attr( (string) $mighty_press_percent )
);
