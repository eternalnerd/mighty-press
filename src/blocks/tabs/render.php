<?php
/**
 * Tabs front-end markup (standard 6.14). Without JavaScript every panel shows
 * under its own title; view.js turns the list on and hides inactive panels.
 *
 * @package MightyPress
 *
 * @var array    $attributes Block attributes.
 * @var string   $content    Rendered tab panels.
 * @var WP_Block $block      Block instance.
 */

use MightyPress\Blocks\Render;

$mighty_press_buttons = '';
$mighty_press_index   = 0;
foreach ( $block->inner_blocks as $mighty_press_tab ) {
	if ( 'mighty-press/tab' !== $mighty_press_tab->name ) {
		continue;
	}
	$mighty_press_panel    = Render::part_id( 'mighty-press-tab', $mighty_press_tab->attributes );
	$mighty_press_title    = wp_kses(
		(string) ( $mighty_press_tab->attributes['title'] ?? '' ),
		array(
			'strong' => array(),
			'em'     => array(),
		)
	);
	$mighty_press_buttons .= sprintf(
		'<button type="button" class="mighty-press-tabs__tab" role="tab" id="%1$s-tab" aria-controls="%1$s" aria-selected="%2$s" tabindex="%3$s">%4$s</button>',
		esc_attr( $mighty_press_panel ),
		0 === $mighty_press_index ? 'true' : 'false',
		0 === $mighty_press_index ? '0' : '-1',
		'' === $mighty_press_title ? esc_html( sprintf( /* translators: %d: tab number. */ __( 'Tab %d', 'mighty-press' ), $mighty_press_index + 1 ) ) : $mighty_press_title // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- wp_kses() above.
	);
	++$mighty_press_index;
}

printf(
	'<div %1$s data-mighty-press-tabs><div class="mighty-press-tabs__list" role="tablist">%2$s</div><div class="mighty-press-tabs__panels">%3$s</div></div>',
	Render::wrapper( 'tabs', $attributes ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_buttons, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
