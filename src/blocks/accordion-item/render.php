<?php
/**
 * Accordion item: a <details> element.
 *
 * @package MightyPress
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Inner blocks HTML.
 * @var WP_Block $block      Block instance.
 */

use MightyPress\Blocks\Icons;
use MightyPress\Blocks\Render;

$mighty_press_extra = array();
if ( ! empty( $block->context['mighty-press/accordionSingle'] ) ) {
	$mighty_press_extra['name'] = 'mighty-press-accordion-' . sanitize_key( (string) ( $block->context['mighty-press/accordionName'] ?? 'group' ) );
}
if ( ! empty( $attributes['open'] ) ) {
	$mighty_press_extra['open'] = 'open';
}
$mighty_press_style = (string) ( $block->context['mighty-press/accordionIcon'] ?? 'chevron' );
$mighty_press_icon  = 'none' === $mighty_press_style ? '' : Icons::svg( 'plus' === $mighty_press_style ? 'plus' : 'chevron-down' );

printf(
	'<details %1$s><summary class="mighty-press-accordion-item__title"><span class="mighty-press-accordion-item__label">%2$s</span>%3$s</summary><div class="mighty-press-accordion-item__content">%4$s</div></details>',
	Render::wrapper( 'accordion-item', $attributes, $mighty_press_extra ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses(
		(string) ( $attributes['title'] ?? '' ),
		array(
			'strong' => array(),
			'em'     => array(),
		)
	),
	$mighty_press_icon, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Bundled SVG.
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
