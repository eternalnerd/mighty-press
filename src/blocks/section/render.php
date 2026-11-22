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

$mighty_press_tag     = Render::tag( $attributes['tagName'] ?? '', array( 'section', 'div', 'header', 'footer', 'main', 'aside', 'article' ), 'section' );
$mighty_press_wrapper = Render::wrapper(
	'section',
	$attributes,
	array( 'class' => empty( $attributes['background']['overlayColor'] ) ? '' : 'has-overlay' )
);

printf(
	'<%1$s %2$s><div class="mighty-press-section__inner">%3$s</div></%1$s>',
	tag_escape( $mighty_press_tag ),
	$mighty_press_wrapper, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
);
