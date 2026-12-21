<?php
/**
 * Slider front-end markup (standard 6.14). The track is a scroll-snap row, so
 * slides can be swiped or scrolled without JavaScript; view.js adds the
 * arrows, dots, autoplay and pause.
 *
 * @package MightyPress
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered slides (ignored when the slides come from a group).
 * @var WP_Block $block      Block instance.
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;
use MightyPress\Blocks\Slides;

if ( 'group' === ( $attributes['source'] ?? 'inner' ) ) {
	$mighty_press_slides = Slides::render_group( (int) ( $attributes['slideGroup'] ?? 0 ) );
	if ( 0 === $mighty_press_slides['count'] ) {
		return; // An empty group prints nothing.
	}
	$mighty_press_html  = $mighty_press_slides['html'];
	$mighty_press_count = $mighty_press_slides['count'];
} else {
	$mighty_press_html  = $content;
	$mighty_press_count = count( $block->inner_blocks );
}

$mighty_press_autoplay = max( 0, min( 60, (int) ( $attributes['autoplay'] ?? 0 ) ) );
$mighty_press_label    = trim( (string) ( $attributes['label'] ?? '' ) );
$mighty_press_controls = '';

if ( ! empty( $attributes['arrows'] ) ) {
	$mighty_press_controls .= sprintf(
		'<button type="button" class="mighty-press-slider__arrow mighty-press-slider__prev" aria-label="%1$s">%2$s</button><button type="button" class="mighty-press-slider__arrow mighty-press-slider__next" aria-label="%3$s">%4$s</button>',
		esc_attr__( 'Previous slide', 'mighty-press' ),
		Icons::svg( 'chevron-left' ),
		esc_attr__( 'Next slide', 'mighty-press' ),
		Icons::svg( 'chevron-right' )
	);
}
if ( ! empty( $attributes['dots'] ) && $mighty_press_count > 1 ) {
	$mighty_press_dots = '';
	for ( $mighty_press_i = 1; $mighty_press_i <= $mighty_press_count; $mighty_press_i++ ) {
		$mighty_press_dots .= sprintf(
			'<button type="button" class="mighty-press-slider__dot" aria-label="%s"></button>',
			/* translators: %d: slide number. */
			esc_attr( sprintf( __( 'Go to slide %d', 'mighty-press' ), $mighty_press_i ) )
		);
	}
	$mighty_press_controls .= '<div class="mighty-press-slider__dots">' . $mighty_press_dots . '</div>';
}
if ( $mighty_press_autoplay ) {
	$mighty_press_controls .= sprintf(
		'<button type="button" class="mighty-press-slider__pause" aria-pressed="false" aria-label="%1$s">%2$s</button>',
		esc_attr__( 'Pause slides', 'mighty-press' ),
		Icons::svg( 'pause' )
	);
}

$mighty_press_wrapper = Render::wrapper(
	'slider',
	$attributes,
	array(
		'role'                     => 'region',
		'aria-roledescription'     => __( 'carousel', 'mighty-press' ),
		'aria-label'               => '' === $mighty_press_label ? __( 'Slides', 'mighty-press' ) : $mighty_press_label,
		'data-mighty-press-slider' => '',
		'data-autoplay'            => (string) $mighty_press_autoplay,
		'data-loop'                => empty( $attributes['loop'] ) ? '0' : '1',
	)
);

printf(
	'<div %1$s><div class="mighty-press-slider__track" tabindex="0">%2$s</div>%3$s</div>',
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_html, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered slide blocks.
	'' === $mighty_press_controls ? '' : '<div class="mighty-press-slider__controls">' . $mighty_press_controls . '</div>' // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
);
