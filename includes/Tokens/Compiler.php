<?php
/**
 * Design token compiler.
 *
 * Pure PHP (no WordPress calls). Turns the resolved token tree into CSS custom
 * properties plus text style classes.
 *
 * @package MightyPress
 */

namespace MightyPress\Tokens;

/**
 * Compiles tokens/base.json (merged with site overrides) to CSS.
 */
final class Compiler {

	/** Fluid type scales between these viewport widths (px). */
	public const FLUID_MIN_VW = 360;
	public const FLUID_MAX_VW = 1280;

	/** Text style property => CSS property, in output order. */
	public const TEXT_STYLE_PROPS = array(
		'family'        => 'font-family',
		'size'          => 'font-size',
		'weight'        => 'font-weight',
		'lineHeight'    => 'line-height',
		'letterSpacing' => 'letter-spacing',
		'transform'     => 'text-transform',
	);

	/**
	 * Merge site overrides onto the base tree. Overrides win key by key.
	 *
	 * @param array $base      Base tokens.
	 * @param array $overrides Site overrides (partial tree).
	 */
	public static function merge( array $base, array $overrides ): array {
		return array_replace_recursive( $base, self::clean( $overrides ) );
	}

	/**
	 * Drop anything from an override tree that isn't a safe key/value.
	 *
	 * @param array $tree Untrusted tree.
	 */
	public static function clean( array $tree ): array {
		$out = array();
		foreach ( $tree as $key => $value ) {
			$key = (string) $key;
			if ( ! self::valid_key( $key ) && 'textStyles' !== $key && ! in_array( $key, array_keys( self::TEXT_STYLE_PROPS ), true ) ) {
				continue;
			}
			if ( is_array( $value ) ) {
				$value = self::clean( $value );
				if ( $value ) {
					$out[ $key ] = $value;
				}
			} elseif ( is_int( $value ) || is_float( $value ) ) {
				$out[ $key ] = $value;
			} elseif ( is_string( $value ) && null !== self::sanitize_value( $value ) ) {
				$out[ $key ] = self::sanitize_value( $value );
			}
		}
		return $out;
	}

	/**
	 * Compile the full stylesheet.
	 *
	 * @param array $tokens Resolved token tree.
	 */
	public static function to_css( array $tokens ): string {
		$vars = self::variables( $tokens );

		$styles = is_array( $tokens['textStyles'] ?? null ) ? $tokens['textStyles'] : array();
		$rules  = '';
		foreach ( $styles as $name => $style ) {
			$name = (string) $name;
			if ( ! self::valid_key( $name ) || ! is_array( $style ) ) {
				continue;
			}
			$declarations = '';
			foreach ( self::TEXT_STYLE_PROPS as $prop => $css_prop ) {
				if ( ! isset( $style[ $prop ] ) ) {
					continue;
				}
				$value = self::reference( (string) $style[ $prop ], $vars );
				if ( null === $value ) {
					continue;
				}
				$var           = '--mighty-press-text-' . $name . '-' . strtolower( preg_replace( '/[A-Z]/', '-$0', $prop ) );
				$vars[ $var ]  = $value;
				$declarations .= $css_prop . ':var(' . $var . ');';
			}
			if ( '' !== $declarations ) {
				$rules .= ':root .mighty-press-text-' . $name . '{' . $declarations . '}';
			}
		}

		$root = '';
		foreach ( $vars as $name => $value ) {
			$root .= $name . ':' . $value . ';';
		}

		return ':root{' . $root . '}' . $rules;
	}

	/**
	 * Flatten every token category to `--mighty-press-*` variables.
	 *
	 * @param array $tokens Token tree.
	 * @return array<string, string>
	 */
	public static function variables( array $tokens ): array {
		$vars = array();
		foreach ( $tokens as $category => $values ) {
			$category = (string) $category;
			if ( 'textStyles' === $category || ! self::valid_key( $category ) || ! is_array( $values ) ) {
				continue;
			}
			self::flatten( $values, '--mighty-press-' . $category, $vars );
		}
		return $vars;
	}

	/**
	 * Fluid font size: `clamp(min, intercept + slope * vw, max)`, all in rem.
	 *
	 * @param float $min Size (rem) at the small viewport.
	 * @param float $max Size (rem) at the large viewport.
	 */
	public static function fluid( float $min, float $max ): string {
		if ( abs( $max - $min ) < 0.00001 ) {
			return self::num( $min ) . 'rem';
		}
		$min_vw    = self::FLUID_MIN_VW / 16;
		$max_vw    = self::FLUID_MAX_VW / 16;
		$slope     = ( $max - $min ) / ( $max_vw - $min_vw );
		$intercept = $min - $slope * $min_vw;
		return 'clamp(' . self::num( $min ) . 'rem, ' . self::num( $intercept ) . 'rem + ' . self::num( $slope * 100 ) . 'vw, ' . self::num( $max ) . 'rem)';
	}

	/**
	 * Accept a token value only if it can't break out of its declaration.
	 *
	 * @param string $value Candidate.
	 */
	public static function sanitize_value( string $value ): ?string {
		$value = trim( $value );
		if ( '' === $value || strlen( $value ) > 300 ) {
			return null;
		}
		if ( preg_match( '/[;{}<>\\\\]|\/\*|expression\s*\(/i', $value ) ) {
			return null;
		}
		return $value;
	}

	/**
	 * Token keys are lowercase words with dashes, or numbers (space scale).
	 *
	 * @param string $key Key.
	 */
	public static function valid_key( string $key ): bool {
		return 1 === preg_match( '/^[a-z0-9]+(?:-[a-z0-9]+)*$/', $key );
	}

	/**
	 * Recursive flatten into `$vars`.
	 *
	 * @param array  $values Subtree.
	 * @param string $prefix Variable prefix.
	 * @param array  $vars   Output (by reference).
	 */
	private static function flatten( array $values, string $prefix, array &$vars ): void {
		foreach ( $values as $key => $value ) {
			$key = (string) $key;
			if ( ! self::valid_key( $key ) ) {
				continue;
			}
			$name = $prefix . '-' . $key;
			if ( is_array( $value ) && isset( $value['min'], $value['max'] ) && is_numeric( $value['min'] ) && is_numeric( $value['max'] ) ) {
				$vars[ $name ] = self::fluid( (float) $value['min'], (float) $value['max'] );
			} elseif ( is_array( $value ) ) {
				self::flatten( $value, $name, $vars );
			} elseif ( is_string( $value ) || is_int( $value ) || is_float( $value ) ) {
				$clean = self::sanitize_value( (string) $value );
				if ( null !== $clean ) {
					$vars[ $name ] = $clean;
				}
			}
		}
	}

	/**
	 * A text style value is either a token reference ("font.heading") or a literal.
	 *
	 * @param string $value Value.
	 * @param array  $vars  Known variables.
	 */
	private static function reference( string $value, array $vars ): ?string {
		if ( preg_match( '/^[a-z]+(?:\.[a-z0-9-]+)+$/', $value ) ) {
			$var = '--mighty-press-' . str_replace( '.', '-', $value );
			return isset( $vars[ $var ] ) ? 'var(' . $var . ')' : null;
		}
		return self::sanitize_value( $value );
	}

	/**
	 * Format a number with up to 4 decimals and no trailing zeros.
	 *
	 * @param float $n Number.
	 */
	private static function num( float $n ): string {
		$s = rtrim( rtrim( number_format( $n, 4, '.', '' ), '0' ), '.' );
		return '-0' === $s ? '0' : $s;
	}
}
