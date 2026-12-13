<?php
/**
 * One tab panel. Its title also prints inside the panel for visitors without
 * JavaScript (hidden once the tabs script runs).
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML.
 */

use MightyPress\Blocks\Render;

$mighty_press_id = Render::part_id( 'mighty-press-tab', $attributes );

$mighty_press_wrapper = Render::wrapper(
	'tab',
	$attributes,
	array(
		'id'              => $mighty_press_id,
		'role'            => 'tabpanel',
		'aria-labelledby' => $mighty_press_id . '-tab',
		'tabindex'        => '0',
	)
);

printf(
	'<div %1$s><p class="mighty-press-tab__title">%2$s</p>%3$s</div>',
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	wp_kses(
		(string) ( $attributes['title'] ?? '' ),
		array(
			'strong' => array(),
			'em'     => array(),
		)
	),
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
