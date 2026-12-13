<?php
/**
 * Bundled icon set (standard 6.13).
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

/**
 * Inline SVG icons from schema/icons.json (built by `npm run icons`).
 * Twin: iconMarkup() in src/utils/icons.js; both must produce the same string.
 */
final class Icons {

	/**
	 * Loaded icon set.
	 *
	 * @var array<string, array>|null
	 */
	private static ?array $icons = null;

	/**
	 * Every icon: key => { viewBox, fill, stroke?, strokeWidth?, body }.
	 */
	public static function all(): array {
		if ( null === self::$icons ) {
			$file        = dirname( __DIR__, 2 ) . '/schema/icons.json';
			$data        = is_readable( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
			self::$icons = is_array( $data ) ? $data : array();
		}
		return self::$icons;
	}

	/**
	 * Inline SVG for an icon, or '' if the key is unknown. Decorative unless a
	 * label is given.
	 *
	 * @param mixed  $key   Icon key.
	 * @param string $label Accessible name ('' = decorative).
	 */
	public static function svg( $key, string $label = '' ): string {
		$icon = is_string( $key ) ? ( self::all()[ $key ] ?? null ) : null;
		if ( ! $icon ) {
			return '';
		}
		$attributes = array(
			'class'   => 'mighty-press-icon',
			'xmlns'   => 'http://www.w3.org/2000/svg',
			'viewBox' => $icon['viewBox'],
			'fill'    => $icon['fill'],
		);
		if ( isset( $icon['stroke'] ) ) {
			$attributes['stroke']       = $icon['stroke'];
			$attributes['stroke-width'] = $icon['strokeWidth'];
		}
		$attributes['width']  = '1em';
		$attributes['height'] = '1em';
		if ( '' === $label ) {
			$attributes['aria-hidden'] = 'true';
		} else {
			$attributes['role']       = 'img';
			$attributes['aria-label'] = $label;
		}
		$attributes['focusable'] = 'false';
		$html                    = '<svg';
		foreach ( $attributes as $name => $value ) {
			$html .= ' ' . $name . '="' . htmlspecialchars( (string) $value, ENT_QUOTES, 'UTF-8' ) . '"';
		}
		// The body comes from the bundled set, never from content.
		return $html . '>' . $icon['body'] . '</svg>';
	}
}
