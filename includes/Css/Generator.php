<?php
/**
 * Instance CSS generator.
 *
 * Pure PHP (no WordPress calls) so it can be tested on its own. Its JavaScript
 * twin is src/css/generator.js; both must produce byte-identical output for the
 * fixtures in tests/fixtures/css. Change them together.
 *
 * @package MightyPress
 */

namespace MightyPress\Css;

/**
 * Turns a block's attributes plus its style map (schema/blocks/*.json) into CSS.
 */
final class Generator {

	/**
	 * Breakpoints in output order. Desktop is the base; smaller ones override.
	 */
	public const MEDIA = array(
		'desktop' => '',
		'tablet'  => '@media (max-width:1024px)',
		'mobile'  => '@media (max-width:767px)',
	);

	private const SIDES = array( 'top', 'right', 'bottom', 'left' );

	private const CORNERS = array(
		'top'    => 'top-left',
		'right'  => 'top-right',
		'bottom' => 'bottom-right',
		'left'   => 'bottom-left',
	);

	/**
	 * Full instance selector, e.g. `:root .mighty-press-section.mighty-press-block-ab12cd34`.
	 *
	 * The `:root` plus two classes (0,3,0) beats theme element styles and the
	 * block's own component CSS (0,2,0) without `!important`.
	 *
	 * @param string $base Block base class.
	 * @param string $id   Block uniqueId.
	 */
	public static function selector( string $base, string $id ): string {
		return ':root .' . $base . '.mighty-press-block-' . $id;
	}

	/**
	 * Whether a uniqueId is safe to put in a class name.
	 *
	 * @param mixed $id Candidate id.
	 */
	public static function valid_id( $id ): bool {
		return is_string( $id ) && 1 === preg_match( '/^[a-z0-9-]{4,32}$/', $id );
	}

	/**
	 * Generate CSS for one block instance.
	 *
	 * @param array  $map        Style map: { base: string, rules: array }.
	 * @param array  $attributes Block attributes.
	 * @param string $id         Block uniqueId.
	 * @param string $custom_css Optional custom CSS; the word `selector` becomes the instance selector.
	 */
	public static function generate( array $map, array $attributes, string $id, string $custom_css = '' ): string {
		if ( ! self::valid_id( $id ) || empty( $map['base'] ) ) {
			return '';
		}

		$root    = self::selector( $map['base'], $id );
		$buckets = array(
			'desktop' => array(),
			'tablet'  => array(),
			'mobile'  => array(),
		);

		foreach ( $map['rules'] ?? array() as $rule ) {
			$value = self::get_path( $attributes, $rule['attr'] );
			if ( null === $value ) {
				continue;
			}
			$selector = $root . ( $rule['selector'] ?? '' );
			foreach ( self::by_device( $value ) as $device => $device_value ) {
				$declarations = self::declarations( $rule, $device_value );
				if ( ! $declarations ) {
					continue;
				}
				if ( ! isset( $buckets[ $device ][ $selector ] ) ) {
					$buckets[ $device ][ $selector ] = array();
				}
				array_push( $buckets[ $device ][ $selector ], ...$declarations );
			}
		}

		$css = '';
		foreach ( self::MEDIA as $device => $media ) {
			$block = '';
			foreach ( $buckets[ $device ] as $selector => $declarations ) {
				$block .= $selector . '{' . implode( '', $declarations ) . '}';
			}
			if ( '' === $block ) {
				continue;
			}
			$css .= '' === $media ? $block : $media . '{' . $block . '}';
		}

		return $css . self::custom_css( $custom_css, $root );
	}

	/**
	 * Resolve a token-or-custom value to a CSS value, or null if empty/invalid.
	 *
	 * @param mixed $value { token: "space.4" } or { custom: "12px" }.
	 */
	public static function resolve( $value ): ?string {
		if ( ! is_array( $value ) ) {
			return null;
		}
		if ( isset( $value['token'] ) && is_string( $value['token'] ) ) {
			if ( 1 !== preg_match( '/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/', $value['token'] ) ) {
				return null;
			}
			$var   = 'var(--mighty-press-' . str_replace( '.', '-', $value['token'] ) . ')';
			$alpha = $value['alpha'] ?? null;
			// Derived color (standard 5.1): the token at alpha% opacity.
			if ( is_int( $alpha ) && $alpha >= 0 && $alpha < 100 ) {
				return 'color-mix(in srgb, ' . $var . ' ' . $alpha . '%, transparent)';
			}
			return $var;
		}
		if ( isset( $value['custom'] ) ) {
			return self::sanitize_value( $value['custom'] );
		}
		return null;
	}

	/**
	 * Accept a raw CSS value only if it cannot break out of its declaration.
	 *
	 * @param mixed $value Candidate value.
	 */
	public static function sanitize_value( $value ): ?string {
		if ( is_int( $value ) || is_float( $value ) ) {
			$value = (string) $value;
		}
		if ( ! is_string( $value ) ) {
			return null;
		}
		$value = trim( $value );
		if ( '' === $value || strlen( $value ) > 400 ) {
			return null;
		}
		if ( preg_match( '/[;{}<>\\\\]|\/\*|url\s*\(|expression\s*\(/i', $value ) ) {
			return null;
		}
		return $value;
	}

	/**
	 * Scope and clean custom CSS.
	 *
	 * @param string $css  Raw custom CSS.
	 * @param string $root Instance selector.
	 */
	public static function custom_css( string $css, string $root ): string {
		$css = str_replace( '<', '', $css );
		$css = preg_replace( '/@import/i', '', $css );
		$css = preg_replace( '/\bselector\b/', $root, $css );
		return trim( $css );
	}

	/**
	 * Split a value into per-device values.
	 *
	 * @param mixed $value Plain value or { desktop, tablet, mobile }.
	 * @return array<string, mixed>
	 */
	private static function by_device( $value ): array {
		if ( ! self::is_responsive( $value ) ) {
			return array( 'desktop' => $value );
		}
		$out = array();
		foreach ( array_keys( self::MEDIA ) as $device ) {
			if ( isset( $value[ $device ] ) ) {
				$out[ $device ] = $value[ $device ];
			}
		}
		return $out;
	}

	/**
	 * A responsive value is a non-empty object whose keys are all device names.
	 *
	 * @param mixed $value Candidate.
	 */
	private static function is_responsive( $value ): bool {
		if ( ! is_array( $value ) || ! $value ) {
			return false;
		}
		foreach ( array_keys( $value ) as $key ) {
			if ( ! isset( self::MEDIA[ $key ] ) ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * CSS declarations (`prop:value;`) for one rule and one device value.
	 *
	 * @param array $rule  Rule from the style map.
	 * @param mixed $value Device value.
	 * @return string[]
	 */
	private static function declarations( array $rule, $value ): array {
		$type     = $rule['type'] ?? 'value';
		$property = $rule['property'];

		switch ( $type ) {
			case 'box':
			case 'corners':
				if ( ! is_array( $value ) ) {
					return array();
				}
				$out = array();
				foreach ( self::SIDES as $side ) {
					$css = self::resolve( $value[ $side ] ?? null );
					if ( null === $css ) {
						continue;
					}
					$name  = 'corners' === $type ? self::CORNERS[ $side ] : $side;
					$out[] = str_replace( '{side}', $name, $property ) . ':' . $css . ';';
				}
				return $out;

			case 'raw':
				$css = self::raw( $rule, $value );
				return null === $css ? array() : array( $property . ':' . $css . ';' );

			case 'image':
				$url = is_array( $value ) ? ( $value['url'] ?? null ) : null;
				if ( ! is_string( $url ) || ! preg_match( '#^(https?://|/)[^"\'\\\\()\s<>]+$#', $url ) ) {
					return array();
				}
				return array( $property . ':url("' . $url . '");' );

			default:
				$css = self::resolve( $value );
				return null === $css ? array() : array( $property . ':' . $css . ';' );
		}
	}

	/**
	 * Raw values: a lookup in `values`, a member of `enum`, or a bounded number.
	 *
	 * @param array $rule  Rule.
	 * @param mixed $value Value.
	 */
	private static function raw( array $rule, $value ): ?string {
		if ( ! is_string( $value ) && ! is_int( $value ) && ! is_float( $value ) ) {
			return null;
		}
		if ( isset( $rule['values'] ) ) {
			$key = (string) $value;
			return isset( $rule['values'][ $key ] ) ? $rule['values'][ $key ] : null;
		}
		if ( isset( $rule['enum'] ) ) {
			return in_array( $value, $rule['enum'], true ) ? (string) $value : null;
		}
		if ( ! is_int( $value ) && ! is_float( $value ) ) {
			return null;
		}
		if ( ( isset( $rule['min'] ) && $value < $rule['min'] ) || ( isset( $rule['max'] ) && $value > $rule['max'] ) ) {
			return null;
		}
		return $value . ( $rule['unit'] ?? '' );
	}

	/**
	 * Read a dotted path from nested arrays.
	 *
	 * @param array  $data Data.
	 * @param string $path Path like "spacing.padding".
	 * @return mixed|null
	 */
	private static function get_path( array $data, string $path ) {
		foreach ( explode( '.', $path ) as $key ) {
			if ( ! is_array( $data ) || ! array_key_exists( $key, $data ) ) {
				return null;
			}
			$data = $data[ $key ];
		}
		return $data;
	}
}
