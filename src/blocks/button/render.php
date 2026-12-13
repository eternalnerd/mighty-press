<?php
/**
 * Button block front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;

use MightyPress\Blocks\Icons;

$mighty_press_variant = Render::tag( $attributes['variant'] ?? '', array( 'fill', 'outline', 'text' ), 'fill' );
$mighty_press_size    = Render::tag( $attributes['size'] ?? '', array( 'small', 'medium', 'large' ), 'medium' );
$mighty_press_url     = (string) ( $attributes['url'] ?? '' );
$mighty_press_extra   = array(
	'class' => 'mighty-press-button--' . $mighty_press_variant . ' mighty-press-button--' . $mighty_press_size . ' ' . Render::text_style_class( $attributes['typography']['preset'] ?? '', 'button' ),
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

$mighty_press_text = wp_kses(
	$attributes['text'] ?? '',
	array(
		'strong' => array(),
		'em'     => array(),
	)
);
// An icon-only button needs a name; a button with text keeps its icon decorative.
$mighty_press_has_text = '' !== trim( wp_strip_all_tags( $mighty_press_text ) );
$mighty_press_icon     = Icons::svg( $attributes['icon'] ?? '', $mighty_press_has_text ? '' : (string) ( $attributes['iconLabel'] ?? '' ) );
$mighty_press_end      = 'start' !== ( $attributes['iconPosition'] ?? 'end' );

printf(
	'<%1$s %2$s>%3$s<span class="mighty-press-button__text">%4$s</span>%5$s</%1$s>',
	tag_escape( $mighty_press_tag ),
	Render::wrapper( 'button', $attributes, $mighty_press_extra ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_end ? '' : $mighty_press_icon, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG; attributes escaped in Icons::svg().
	$mighty_press_text, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Filtered by wp_kses() above.
	$mighty_press_end ? $mighty_press_icon : '' // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG; attributes escaped in Icons::svg().
);
