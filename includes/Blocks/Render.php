<?php
/**
 * Shared render helpers for render.php files.
 *
 * @package MightyPress
 */

namespace MightyPress\Blocks;

use MightyPress\Css\Generator;
use MightyPress\Css\Instance;
use MightyPress\Tokens\Store;

/**
 * Builds wrapper attributes and queues instance CSS. Mirrors src/utils/wrapper.js.
 */
final class Render {

	private const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Wrapper attributes for a block, with its instance CSS queued.
	 *
	 * @param string $name       Block name ("mighty-press/section" or an add-on's), or a short name for MightyPress's own ("section").
	 * @param array  $attributes Block attributes.
	 * @param array  $extra      Extra wrapper attributes; `class` is appended.
	 */
	public static function wrapper( string $name, array $attributes, array $extra = array() ): string {
		$map     = Registry::map( $name );
		$id      = (string) ( $attributes['uniqueId'] ?? '' );
		$classes = array( $map['base'] ?? '' );

		if ( $map && Generator::valid_id( $id ) ) {
			$classes[] = 'mighty-press-block-' . $id;
			Instance::add( Generator::generate( $map, $attributes, $id, (string) ( $attributes['customCss'] ?? '' ) ) );
		}

		$classes = array_merge( $classes, self::scheme_classes( $attributes ), self::motion_classes( $attributes, $extra ) );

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

		// Custom HTML attributes never replace the block's own (standard 6.10).
		$extra += self::html_attributes( $attributes['htmlAttributes'] ?? null );

		return get_block_wrapper_attributes( $extra );
	}

	/** Hover effects (standard 6.16). Twin: HOVER_EFFECTS in src/utils/wrapper.js. */
	public const HOVER_EFFECTS = array( 'lift', 'grow', 'glow', 'dim' );

	/** Entrance animations (standard 6.16). Twin: ENTRANCES in src/utils/wrapper.js. */
	public const ENTRANCES = array( 'fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom' );

	/**
	 * Hover and entrance classes from the `motion` attribute, unless the site
	 * turned animations off. An entrance enqueues the small reveal script and
	 * sets its delay as an inline variable.
	 *
	 * @param array $attributes Block attributes.
	 * @param array $extra      Wrapper attributes (style is added to).
	 * @return string[]
	 */
	public static function motion_classes( array $attributes, array &$extra ): array {
		$motion = is_array( $attributes['motion'] ?? null ) ? $attributes['motion'] : array();
		if ( ! $motion || ! Store::settings()['animations'] ) {
			return array();
		}
		$classes = array();
		$hover   = (string) ( $motion['hover'] ?? '' );
		if ( in_array( $hover, self::HOVER_EFFECTS, true ) ) {
			$classes[] = 'has-hover-' . $hover;
		}
		$entrance = (string) ( $motion['entrance'] ?? '' );
		if ( in_array( $entrance, self::ENTRANCES, true ) ) {
			$classes[] = 'has-entrance';
			$classes[] = 'has-entrance-' . $entrance;
			$delay     = (int) ( $motion['delay'] ?? 0 );
			if ( $delay > 0 ) {
				$extra['style'] = trim( ( $extra['style'] ?? '' ) . ';--mighty-press-entrance-delay:' . min( $delay, 3000 ) . 'ms', ';' );
			}
			wp_enqueue_script( 'mighty-press-motion' );
		}
		return $classes;
	}

	/** Allowed custom HTML attribute names (standard 6.10). Twin: HTML_ATTRIBUTE_NAME in src/utils/wrapper.js. */
	public const HTML_ATTRIBUTE_NAME = '/^(?:data-[a-z0-9][a-z0-9_.-]{0,63}|aria-[a-z]{1,32}|role|title|lang|dir|tabindex)$/';

	/** Longest custom HTML attribute value. */
	public const HTML_ATTRIBUTE_MAX = 500;

	/**
	 * Custom HTML attributes from the `htmlAttributes` list
	 * (`[ { name, value } ]`): allow-listed names, string values; `tabindex`
	 * only -1 or 0, `dir` only ltr, rtl or auto. Values are escaped by
	 * get_block_wrapper_attributes(). Twin: htmlAttributes() in
	 * src/utils/wrapper.js.
	 *
	 * @param mixed $items Attribute value.
	 * @return array<string, string> name => value.
	 */
	public static function html_attributes( $items ): array {
		$out = array();
		foreach ( is_array( $items ) ? $items : array() as $item ) {
			$name  = is_array( $item ) && is_string( $item['name'] ?? null ) ? strtolower( trim( $item['name'] ) ) : '';
			$value = is_array( $item ) && is_scalar( $item['value'] ?? null ) ? (string) $item['value'] : '';
			if ( 1 !== preg_match( self::HTML_ATTRIBUTE_NAME, $name ) || strlen( $value ) > self::HTML_ATTRIBUTE_MAX ) {
				continue;
			}
			if ( ( 'tabindex' === $name && ! in_array( $value, array( '-1', '0' ), true ) ) || ( 'dir' === $name && ! in_array( $value, array( 'ltr', 'rtl', 'auto' ), true ) ) ) {
				continue;
			}
			$out[ $name ] = $value;
		}
		return $out;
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
		if ( in_array( $texture, self::BACKGROUND_TEXTURES, true ) || ( 'custom' === $texture && ! empty( $background['textureImage']['url'] ) ) ) {
			$classes[] = 'has-texture';
			$classes[] = 'has-texture-' . $texture;
		}
		if ( ! empty( $background['image']['url'] ) ) {
			if ( ! empty( $background['fixed'] ) ) {
				$classes[] = 'has-fixed-background';
			} elseif ( ! empty( $background['parallax'] ) ) {
				$classes[] = 'has-parallax';
			}
		}
		return implode( ' ', $classes );
	}

	/**
	 * Shape divider markup for a Section's `dividers` attribute (standard
	 * 6.16): one absolutely placed SVG per side, shapes from
	 * schema/dividers.json. Mirrors the editor's Dividers component.
	 *
	 * @param array $attributes Block attributes.
	 */
	public static function dividers( array $attributes ): string {
		static $data = null;
		if ( null === $data ) {
			$json = file_get_contents( MIGHTY_PRESS_DIR . 'schema/dividers.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
			$data = is_string( $json ) ? json_decode( $json, true ) : array();
		}
		$dividers = is_array( $attributes['dividers'] ?? null ) ? $attributes['dividers'] : array();
		$out      = '';
		foreach ( array( 'top', 'bottom' ) as $side ) {
			$shape = (string) ( $dividers[ $side ]['shape'] ?? '' );
			if ( ! isset( $data['shapes'][ $shape ] ) ) {
				continue;
			}
			$out .= sprintf(
				'<div class="mighty-press-section__divider is-%1$s%2$s" aria-hidden="true"><svg viewBox="%3$s" preserveAspectRatio="none" focusable="false"><path d="%4$s"/></svg></div>',
				$side,
				empty( $dividers[ $side ]['flip'] ) ? '' : ' is-flipped',
				esc_attr( (string) $data['viewBox'] ),
				esc_attr( (string) $data['shapes'][ $shape ] )
			);
		}
		return $out;
	}

	/** Section effect layers (standard 6.16). Twin: EFFECT_LAYERS in src/utils/wrapper.js. */
	public const EFFECT_LAYERS = array( 'glow', 'aurora', 'beams', 'particles' );

	/**
	 * Effect layer markup for a Section's `effect` attribute: one decorative
	 * element; it moves only when `effect.animate` is on and the site allows
	 * animations.
	 *
	 * @param array $attributes Block attributes.
	 */
	public static function effect( array $attributes ): string {
		$effect = is_array( $attributes['effect'] ?? null ) ? $attributes['effect'] : array();
		$layer  = (string) ( $effect['layer'] ?? '' );
		if ( ! in_array( $layer, self::EFFECT_LAYERS, true ) ) {
			return '';
		}
		$animated = ! empty( $effect['animate'] ) && Store::settings()['animations'];
		return '<div class="mighty-press-section__effect is-' . $layer . ( $animated ? ' is-animated' : '' ) . '" aria-hidden="true"></div>';
	}

	/**
	 * Color scheme classes (standard 4.5) for blocks with a `scheme`
	 * attribute: `has-scheme mighty-press-scheme-{key}`, where key is
	 * `inverse`, `light`, `dark` or another `schemes` key. Mirrors
	 * schemeClasses() in src/utils/wrapper.js.
	 *
	 * @param array $attributes Block attributes.
	 * @return string[]
	 */
	public static function scheme_classes( array $attributes ): array {
		$scheme = $attributes['scheme'] ?? '';
		if ( ! is_string( $scheme ) || ! preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $scheme ) ) {
			return array();
		}
		return array( 'has-scheme', 'mighty-press-scheme-' . $scheme );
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
	 * A stable element id for a block's part (tab panels, accordion items):
	 * from its uniqueId, or a hash of its attributes. A parent and the child
	 * itself get the same id from the same attributes.
	 *
	 * @param string $prefix     Id prefix, e.g. "mighty-press-tab".
	 * @param array  $attributes The block's attributes.
	 */
	public static function part_id( string $prefix, array $attributes ): string {
		$id = (string) ( $attributes['uniqueId'] ?? '' );
		if ( ! Generator::valid_id( $id ) ) {
			$id = substr( md5( (string) wp_json_encode( $attributes ) ), 0, 8 );
		}
		return $prefix . '-' . $id;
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
