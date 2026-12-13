<?php
/**
 * Card front-end markup.
 *
 * @package MightyPress
 *
 * @var array  $attributes Block attributes.
 * @var string $content    Inner blocks HTML.
 */

use MightyPress\Blocks\Render;

$mighty_press_url  = (string) ( $attributes['url'] ?? '' );
$mighty_press_link = '';
if ( '' !== $mighty_press_url ) {
	// One link over the whole card; links and buttons inside stay clickable (standard 6.14).
	$mighty_press_label = trim( (string) ( $attributes['linkLabel'] ?? '' ) );
	$mighty_press_link  = sprintf(
		'<a class="mighty-press-card__link" href="%1$s"%2$s%3$s></a>',
		esc_url( $mighty_press_url ),
		'' === $mighty_press_label ? '' : ' aria-label="' . esc_attr( $mighty_press_label ) . '"',
		empty( $attributes['opensInNewTab'] ) ? '' : ' target="_blank" rel="noopener"'
	);
}

printf(
	'<div %1$s>%2$s%3$s</div>',
	Render::wrapper( 'card', $attributes, array( 'class' => '' === $mighty_press_url ? '' : 'has-link' ) ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$content, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Rendered inner blocks.
	$mighty_press_link // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped above.
);
