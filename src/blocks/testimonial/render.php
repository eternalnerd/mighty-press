<?php
/**
 * Testimonial front-end markup (standard 6.14).
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;

$mighty_press_quote  = (string) ( $attributes['quote'] ?? '' );
$mighty_press_name   = trim( wp_strip_all_tags( (string) ( $attributes['name'] ?? '' ) ) );
$mighty_press_role   = trim( wp_strip_all_tags( (string) ( $attributes['role'] ?? '' ) ) );
$mighty_press_id     = (int) ( $attributes['imageId'] ?? 0 );
$mighty_press_url    = (string) ( $attributes['imageUrl'] ?? '' );
$mighty_press_layout = Render::tag( $attributes['layout'] ?? '', array( 'stacked', 'side' ), 'stacked' );

$mighty_press_avatar = '';
if ( $mighty_press_id ) {
	$mighty_press_avatar = wp_get_attachment_image(
		$mighty_press_id,
		'thumbnail',
		false,
		array(
			'class' => 'mighty-press-testimonial__avatar',
			'alt'   => '',
		)
	);
}
if ( '' === $mighty_press_avatar && '' !== $mighty_press_url ) {
	$mighty_press_avatar = '<img class="mighty-press-testimonial__avatar" src="' . esc_url( $mighty_press_url ) . '" alt="" loading="lazy" decoding="async" />';
}

$mighty_press_rating = (int) round( (float) ( $attributes['rating'] ?? 0 ) );
$mighty_press_stars  = '';
if ( $mighty_press_rating > 0 ) {
	$mighty_press_rating = min( 5, $mighty_press_rating );
	$mighty_press_stars  = '<div class="mighty-press-testimonial__rating" role="img" aria-label="' . esc_attr(
		sprintf( /* translators: %d: number of stars. */ __( 'Rated %d out of 5', 'mighty-press' ), $mighty_press_rating )
	) . '">' . str_repeat( Icons::svg( 'star-filled' ), $mighty_press_rating ) . str_repeat( Icons::svg( 'star-empty' ), 5 - $mighty_press_rating ) . '</div>';
}

$mighty_press_author = '';
if ( '' !== $mighty_press_name || '' !== $mighty_press_avatar ) {
	$mighty_press_author = sprintf(
		'<figcaption class="mighty-press-testimonial__author">%1$s<span class="mighty-press-testimonial__meta"><cite class="mighty-press-testimonial__name">%2$s</cite>%3$s</span></figcaption>',
		$mighty_press_avatar,
		esc_html( $mighty_press_name ),
		'' === $mighty_press_role ? '' : '<span class="mighty-press-testimonial__role">' . esc_html( $mighty_press_role ) . '</span>'
	);
}

printf(
	'<figure %1$s>%2$s<blockquote class="mighty-press-testimonial__quote"><p>%3$s</p></blockquote>%4$s</figure>',
	Render::wrapper( 'testimonial', $attributes, array( 'class' => 'is-layout-' . $mighty_press_layout ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_stars, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG, escaped label.
	wp_kses_post( $mighty_press_quote ),
	$mighty_press_author // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
);
