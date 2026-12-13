<?php
/**
 * Advanced Image front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_id  = (int) ( $attributes['id'] ?? 0 );
$mighty_press_url = (string) ( $attributes['url'] ?? '' );
$mighty_press_alt = (string) ( $attributes['alt'] ?? '' );
if ( ! $mighty_press_id && '' === $mighty_press_url ) {
	return;
}

// A bound URL (standard 6.9) wins over the picked attachment.
$mighty_press_bound = isset( $attributes['metadata']['bindings']['url'] );
$mighty_press_img   = '';
if ( $mighty_press_id && ! $mighty_press_bound ) {
	$mighty_press_args = array( 'class' => 'mighty-press-image__img' );
	if ( '' !== $mighty_press_alt ) {
		$mighty_press_args['alt'] = $mighty_press_alt;
	}
	$mighty_press_img = wp_get_attachment_image( $mighty_press_id, sanitize_key( (string) ( $attributes['sizeSlug'] ?? 'large' ) ), false, $mighty_press_args );
}
if ( '' === $mighty_press_img && '' !== $mighty_press_url ) {
	$mighty_press_img = sprintf(
		'<img class="mighty-press-image__img" src="%1$s" alt="%2$s" loading="lazy" decoding="async" />',
		esc_url( $mighty_press_url ),
		esc_attr( $mighty_press_alt )
	);
}
if ( '' === $mighty_press_img ) {
	return;
}

$mighty_press_href = (string) ( $attributes['href'] ?? '' );
if ( '' !== $mighty_press_href ) {
	$mighty_press_img = sprintf(
		'<a class="mighty-press-image__link" href="%1$s"%2$s>%3$s</a>',
		esc_url( $mighty_press_href ),
		empty( $attributes['opensInNewTab'] ) ? '' : ' target="_blank" rel="noopener"',
		$mighty_press_img
	);
}

$mighty_press_caption = (string) ( $attributes['caption'] ?? '' );
$mighty_press_classes = array();
$mighty_press_align   = Render::tag( $attributes['align'] ?? '', array( 'left', 'center', 'right', 'wide', 'full' ), '' );
if ( '' !== $mighty_press_align ) {
	$mighty_press_classes[] = 'align' . $mighty_press_align;
}
if ( ! empty( $attributes['glow']['color'] ) || isset( $attributes['glow']['size'] ) ) {
	$mighty_press_classes[] = 'has-glow';
}

$mighty_press_figcaption = '';
if ( '' !== trim( wp_strip_all_tags( $mighty_press_caption ) ) ) {
	$mighty_press_figcaption = '<figcaption class="mighty-press-image__caption">' . wp_kses_post( $mighty_press_caption ) . '</figcaption>';
}

printf(
	'<figure %1$s>%2$s%3$s</figure>',
	Render::wrapper( 'image', $attributes, array( 'class' => implode( ' ', $mighty_press_classes ) ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_img, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Built from escaped parts or wp_get_attachment_image().
	$mighty_press_figcaption // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- wp_kses_post().
);
