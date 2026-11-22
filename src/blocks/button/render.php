<?php
/**
 * Button block front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

$mighty_press_variant = Render::tag( $attributes['variant'] ?? '', array( 'fill', 'outline', 'text' ), 'fill' );
$mighty_press_url     = (string) ( $attributes['url'] ?? '' );
$mighty_press_extra   = array(
	'class' => 'mighty-press-button--' . $mighty_press_variant . ' ' . Render::text_style_class( $attributes['typography']['preset'] ?? '', 'button' ),
);

if ( '' !== $mighty_press_url ) {
	$mighty_press_extra['href'] = esc_url( $mighty_press_url );
	$mighty_press_rel           = trim( (string) ( $attributes['rel'] ?? '' ) );
	if ( ! empty( $attributes['opensInNewTab'] ) ) {
		$mighty_press_extra['target'] = '_blank';
		$mighty_press_rel             = trim( $mighty_press_rel . ' noopener' );
	}
	if ( '' !== $mighty_press_rel ) {
		$mighty_press_extra['rel'] = $mighty_press_rel;
	}
}

$mighty_press_tag = '' === $mighty_press_url ? 'span' : 'a';

printf(
	'<%1$s %2$s>%3$s</%1$s>',
	tag_escape( $mighty_press_tag ),
	Render::wrapper( 'button', $attributes, $mighty_press_extra ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses(
		$attributes['text'] ?? '',
		array(
			'strong' => array(),
			'em'     => array(),
		)
	)
);
