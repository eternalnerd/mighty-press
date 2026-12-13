<?php
/**
 * Brand front-end markup (standard 6.14): the site logo, title and tagline
 * from Settings > General and the Customizer / Site Editor logo.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_parts = '';
$mighty_press_title = get_bloginfo( 'name' );

if ( ! empty( $attributes['showLogo'] ) ) {
	$mighty_press_logo_id = (int) get_theme_mod( 'custom_logo' );
	if ( $mighty_press_logo_id ) {
		$mighty_press_parts .= wp_get_attachment_image(
			$mighty_press_logo_id,
			'full',
			false,
			array(
				'class'   => 'mighty-press-brand__logo',
				// The title next to it already names the site.
				'alt'     => empty( $attributes['showTitle'] ) ? $mighty_press_title : '',
				'loading' => false,
			)
		);
	}
}
$mighty_press_text = '';
if ( ! empty( $attributes['showTitle'] ) && '' !== $mighty_press_title ) {
	$mighty_press_text .= '<span class="mighty-press-brand__title">' . esc_html( $mighty_press_title ) . '</span>';
}
$mighty_press_tagline = get_bloginfo( 'description' );
if ( ! empty( $attributes['showTagline'] ) && '' !== $mighty_press_tagline ) {
	$mighty_press_text .= '<span class="mighty-press-brand__tagline">' . esc_html( $mighty_press_tagline ) . '</span>';
}
if ( '' !== $mighty_press_text ) {
	$mighty_press_parts .= '<span class="mighty-press-brand__text">' . $mighty_press_text . '</span>';
}
if ( '' === $mighty_press_parts ) {
	return;
}

if ( ! empty( $attributes['linkHome'] ) ) {
	$mighty_press_current = is_front_page() && ! is_paged();
	$mighty_press_parts   = sprintf(
		'<a class="mighty-press-brand__link" href="%1$s" rel="home"%2$s>%3$s</a>',
		esc_url( home_url( '/' ) ),
		$mighty_press_current ? ' aria-current="page"' : '',
		$mighty_press_parts
	);
}

$mighty_press_classes = array( 'is-layout-' . Render::tag( $attributes['layout'] ?? '', array( 'row', 'column' ), 'row' ) );
if ( ! empty( $attributes['glow']['color'] ) ) {
	$mighty_press_classes[] = 'has-glow';
}

printf(
	'<div %1$s>%2$s</div>',
	Render::wrapper( 'brand', $attributes, array( 'class' => implode( ' ', $mighty_press_classes ) ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_parts // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
);
