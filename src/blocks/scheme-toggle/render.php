<?php
/**
 * Dark mode toggle (standard 4.5, 6.14). Prints nothing when the site has no
 * dark mode. The button drives window.mightyPressScheme.
 *
 * @package MightyPress
 *
 * @var array $attributes Block attributes.
 */

use MightyPress\Blocks\Render;
use MightyPress\Tokens\Store;

if ( ! Store::has_dark_mode() ) {
	return;
}

$mighty_press_label = trim( wp_strip_all_tags( (string) ( $attributes['label'] ?? '' ) ) );
$mighty_press_label = '' === $mighty_press_label ? __( 'Dark mode', 'mighty-press' ) : $mighty_press_label;
$mighty_press_icons = '<svg class="mighty-press-scheme-toggle__sun" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg>'
	. '<svg class="mighty-press-scheme-toggle__moon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"/></svg>';

printf(
	'<button type="button" %1$s aria-pressed="false" data-mighty-press-scheme-toggle>%2$s<span class="mighty-press-scheme-toggle__label%3$s">%4$s</span></button>',
	Render::wrapper( 'scheme-toggle', $attributes ), // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by get_block_wrapper_attributes().
	$mighty_press_icons, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Static SVG.
	empty( $attributes['showLabel'] ) ? ' is-visually-hidden' : '',
	esc_html( $mighty_press_label )
);
