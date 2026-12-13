<?php
/**
 * Icon front-end markup.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;

$mighty_press_label = trim( (string) ( $attributes['label'] ?? '' ) );
$mighty_press_svg   = Icons::svg( $attributes['icon'] ?? '', $mighty_press_label );
if ( '' === $mighty_press_svg ) {
	return;
}
$mighty_press_shape = Render::tag( $attributes['shape'] ?? '', array( 'none', 'circle', 'square', 'rounded' ), 'none' );
$mighty_press_url   = (string) ( $attributes['url'] ?? '' );
$mighty_press_inner = '' === $mighty_press_url
	? '<span class="mighty-press-icon-block__inner">' . $mighty_press_svg . '</span>'
	: sprintf(
		'<a class="mighty-press-icon-block__inner" href="%1$s"%2$s>%3$s</a>',
		esc_url( $mighty_press_url ),
		empty( $attributes['opensInNewTab'] ) ? '' : ' target="_blank" rel="noopener"',
		$mighty_press_svg
	);

printf(
	'<div %1$s>%2$s</div>',
	Render::wrapper( 'icon', $attributes, array( 'class' => 'is-shape-' . $mighty_press_shape ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_inner // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG and escaped URL.
);
