<?php
/**
 * Section block front-end markup.
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML.
 */

use MightyPress\Blocks\Render;

$mighty_press_tag = Render::tag( $attributes['tagName'] ?? '', array( 'section', 'div', 'header', 'footer', 'main', 'aside', 'article' ), 'section' );
// Sticky / overlay (standard 6.14): classes switch the behaviour on; the
// per-device position comes from the instance CSS variables.
$mighty_press_classes = array( Render::background_classes( $attributes ) );
$mighty_press_sticky  = is_array( $attributes['sticky'] ?? null ) && in_array( 'on', $attributes['sticky'], true );
if ( $mighty_press_sticky ) {
	$mighty_press_classes[] = 'is-sticky';
}
if ( ! empty( $attributes['overlay'] ) ) {
	$mighty_press_classes[] = 'is-overlay';
}
if ( (float) ( $attributes['backdropBlur'] ?? 0 ) > 0 ) {
	$mighty_press_classes[] = 'has-backdrop-blur';
}
$mighty_press_extra = array( 'class' => trim( implode( ' ', $mighty_press_classes ) ) );
if ( $mighty_press_sticky || ! empty( $attributes['overlay'] ) ) {
	$mighty_press_extra['data-mighty-press-sticky'] = '';
}
$mighty_press_wrapper = Render::wrapper( 'section', $attributes, $mighty_press_extra );

printf(
	'<%1$s %2$s>%3$s<div class="mighty-press-section__inner">%4$s</div></%1$s>',
	tag_escape( $mighty_press_tag ),
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	Render::effect( $attributes ) . Render::dividers( $attributes ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG paths.
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
