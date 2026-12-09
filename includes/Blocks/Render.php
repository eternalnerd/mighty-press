<?php
/**
 * Shared render helpers for render.php files.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

use MightyPress\Css\Generator;
use MightyPress\Css\Instance;

/**
 * Builds wrapper attributes and queues instance CSS. Mirrors src/utils/wrapper.js.
 */
final class Render {

	private const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Wrapper attributes for a block, with its instance CSS queued.
	 *
	 * @param string $name       Short block name, e.g. "section".
	 * @param array  $attributes Block attributes.
	 * @param array  $extra      Extra wrapper attributes; `class` is appended.
	 */
	public static function wrapper( string $name, array $attributes, array $extra = array() ): string {
		$map     = Registry::map( $name );
		$id      = (string) ( $attributes['uniqueId'] ?? '' );
		$classes = array( $map['base'] ?? 'mighty-press-' . $name );

		if ( Generator::valid_id( $id ) ) {
			$classes[] = 'mighty-press-block-' . $id;
			Instance::add( Generator::generate( $map, $attributes, $id, (string) ( $attributes['customCss'] ?? '' ) ) );
		}

		foreach ( self::DEVICES as $device ) {
			if ( ! empty( $attributes['visibility'][ 'hideOn' . ucfirst( $device ) ] ) ) {
				$classes[] = 'mighty-press-u-hide-' . $device;
			}
		}

		if ( ! empty( $extra['class'] ) ) {
			$classes[] = $extra['class'];
		}
		$extra['class'] = implode( ' ', array_map( 'sanitize_html_class', array_filter( explode( ' ', implode( ' ', $classes ) ) ) ) );

		if ( ! empty( $attributes['anchor'] ) ) {
			$extra['id'] = sanitize_title( $attributes['anchor'] );
		}

		return get_block_wrapper_attributes( $extra );
	}

	/**
	 * Built-in background textures (standard 6.7). Keep in sync with
	 * BACKGROUND_TEXTURES in src/utils/wrapper.js.
	 */
	public const BACKGROUND_TEXTURES = array( 'dots', 'grid', 'lines', 'crosshatch', 'grain' );

	/**
	 * State classes for the `background` attribute group: overlay, texture
	 * and fixed image. Mirrors backgroundClasses() in src/utils/wrapper.js.
	 *
	 * @param array $attributes Block attributes.
	 */
	public static function background_classes( array $attributes ): string {
		$background = is_array( $attributes['background'] ?? null ) ? $attributes['background'] : array();
		$classes    = array();
		if ( ! empty( $background['overlayColor'] ) ) {
			$classes[] = 'has-overlay';
		}
		$texture = $background['texture'] ?? '';
		if ( in_array( $texture, self::BACKGROUND_TEXTURES, true ) ) {
			$classes[] = 'has-texture';
			$classes[] = 'has-texture-' . $texture;
		}
		if ( ! empty( $background['fixed'] ) && ! empty( $background['image']['url'] ) ) {
			$classes[] = 'has-fixed-background';
		}
		return implode( ' ', $classes );
	}

	/**
	 * Class for a text style preset, e.g. "mighty-press-text-h2".
	 *
	 * @param mixed  $preset   Chosen preset.
	 * @param string $fallback Default preset.
	 */
	public static function text_style_class( $preset, string $fallback ): string {
		$preset = is_string( $preset ) && '' !== $preset ? $preset : $fallback;
		return 'mighty-press-text-' . sanitize_key( $preset );
	}

	/**
	 * Pick an allowed tag, or the default.
	 *
	 * @param mixed  $tag     Requested tag.
	 * @param array  $allowed Allowed tags.
	 * @param string $default_tag Default.
	 */
	public static function tag( $tag, array $allowed, string $default_tag ): string {
		return in_array( $tag, $allowed, true ) ? $tag : $default_tag;
	}
}
