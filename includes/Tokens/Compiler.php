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

	/**
	 * Top-level keys that are not token categories (no variables of their own).
	 */
	public const RESERVED = array( 'textStyles', 'schemes' );

	/**
	 * Token categories every color scheme re-declares. Gradients are built
	 * from color variables, so they must be re-declared where colors change.
	 */
	public const SCHEME_CATEGORIES = array( 'color', 'gradient' );

	/** Page color mode settings (standard 4.5). */
	public const DARK_MODES = array( 'off', 'system', 'light', 'dark' );

	/** Attribute on <html> holding the page's current scheme. */
	public const SCHEME_ATTR = 'data-mighty-press-scheme';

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
	 * @param array  $tokens    Resolved token tree.
	 * @param string $dark_mode One of DARK_MODES: how the page uses `schemes.dark`.
	 * @param array  $fonts     Font faces (see font_faces()).
	 */
	public static function to_css( array $tokens, string $dark_mode = 'system', array $fonts = array() ): string {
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

		return self::font_faces( $fonts ) . ':root{' . $root . '}' . $rules . self::schemes_css( $tokens, $dark_mode );
	}

	/**
	 * Color schemes (standard 4.5). `schemes.{key}` is a partial token tree
	 * (usually `color` and `gradient`) applied over the normal tokens:
	 *
	 * - `.mighty-press-scheme-{key}` and `.mighty-press-scheme-light` re-declare
	 *   the color and gradient variables on an element, so its contents follow.
	 * - `schemes.dark` is also the page's dark mode, chosen by the
	 *   `data-mighty-press-scheme` attribute on <html> (set before first paint
	 *   by the head script), and `.mighty-press-scheme-inverse` is whichever of
	 *   light and dark the page isn't.
	 *
	 * @param array  $tokens    Resolved token tree.
	 * @param string $dark_mode One of DARK_MODES.
	 */
	public static function schemes_css( array $tokens, string $dark_mode = 'system' ): string {
		$schemes = is_array( $tokens['schemes'] ?? null ) ? $tokens['schemes'] : array();
		if ( ! $schemes ) {
			return '';
		}
		$dark_mode = in_array( $dark_mode, self::DARK_MODES, true ) ? $dark_mode : 'system';
		$light     = self::scheme_block( $tokens, array(), 'light' );
		$css       = ':root .mighty-press-scheme-light{' . $light . '}';
		$dark      = '';

		foreach ( $schemes as $key => $scheme ) {
			$key = (string) $key;
			if ( ! self::valid_key( $key ) || 'light' === $key || 'inverse' === $key || ! is_array( $scheme ) ) {
				continue;
			}
			$mode  = $scheme['color-scheme'] ?? ( 'dark' === $key ? 'dark' : '' );
			$block = self::scheme_block( $tokens, $scheme, in_array( $mode, array( 'light', 'dark' ), true ) ? $mode : '' );
			$css  .= ':root .mighty-press-scheme-' . $key . '{' . $block . '}';
			if ( 'dark' === $key ) {
				$dark = $block;
			}
		}

		if ( '' === $dark ) {
			return $css;
		}

		$attr    = '[' . self::SCHEME_ATTR . '=dark]';
		$no_attr = ':not([' . self::SCHEME_ATTR . '])';
		if ( 'off' === $dark_mode ) {
			// The page is always light; inverse sections are dark.
			return $css . ':root .mighty-press-scheme-inverse{' . $dark . '}';
		}
		$css .= ':root' . $attr . '{' . $dark . '}';
		if ( 'system' === $dark_mode ) {
			// Without JavaScript, follow the system setting.
			$css .= '@media (prefers-color-scheme:dark){:root' . $no_attr . '{' . $dark . '}}';
		} elseif ( 'dark' === $dark_mode ) {
			$css .= ':root' . $no_attr . '{' . $dark . '}';
		}
		return $css
			. ':root:not(' . $attr . ') .mighty-press-scheme-inverse{' . $dark . '}'
			. ':root' . $attr . ' .mighty-press-scheme-inverse{' . $light . '}';
	}

	/**
	 * Declarations for one scheme: the scheme categories (and any other
	 * category the scheme overrides) with the scheme merged over the tokens.
	 *
	 * @param array  $tokens Resolved token tree.
	 * @param array  $scheme Partial token tree.
	 * @param string $mode   `light`, `dark` or '' (no color-scheme property).
	 */
	private static function scheme_block( array $tokens, array $scheme, string $mode ): string {
		$categories = self::SCHEME_CATEGORIES;
		foreach ( array_keys( $scheme ) as $category ) {
			if ( is_array( $scheme[ $category ] ) && ! in_array( (string) $category, self::RESERVED, true ) ) {
				$categories[] = (string) $category;
			}
		}
		$merged = self::merge( $tokens, $scheme );
		$subset = array();
		foreach ( array_unique( $categories ) as $category ) {
			if ( isset( $merged[ $category ] ) && is_array( $merged[ $category ] ) ) {
				$subset[ $category ] = $merged[ $category ];
			}
		}
		$out = '';
		foreach ( self::variables( $subset ) as $name => $value ) {
			$out .= $name . ':' . $value . ';';
		}
		return $out . ( '' !== $mode ? 'color-scheme:' . $mode . ';' : '' );
	}

	/**
	 * `@font-face` rules. Each face: family, src (absolute or root-relative
	 * URL of a woff2/woff/ttf/otf file), weight (`400` or a `100 900` range),
	 * style (normal/italic), optional unicodeRange (`U+0000-00FF, U+0131`).
	 * Invalid faces are skipped.
	 *
	 * @param array $fonts Font faces.
	 */
	public static function font_faces( array $fonts ): string {
		$formats = array(
			'woff2' => 'woff2',
			'woff'  => 'woff',
			'ttf'   => 'truetype',
			'otf'   => 'opentype',
		);
		$css     = '';
		foreach ( $fonts as $face ) {
			if ( ! is_array( $face ) ) {
				continue;
			}
			$family = trim( (string) ( $face['family'] ?? '' ) );
			$src    = trim( (string) ( $face['src'] ?? '' ) );
			$weight = trim( (string) ( $face['weight'] ?? '400' ) );
			$style  = (string) ( $face['style'] ?? 'normal' );
			$range  = trim( (string) ( $face['unicodeRange'] ?? '' ) );
			$ext    = strtolower( (string) pathinfo( (string) parse_url( $src, PHP_URL_PATH ), PATHINFO_EXTENSION ) ); // phpcs:ignore WordPress.WP.AlternativeFunctions.parse_url_parse_url -- Pure PHP, no WordPress.
			if (
				! preg_match( '/^[A-Za-z0-9][A-Za-z0-9 _-]{0,63}$/', $family )
				|| ! preg_match( '#^(https?://|/)[^\s"\'()<>\\\\;{}]+$#', $src )
				|| ! preg_match( '/^[1-9]00(?: [1-9]00)?$/', $weight )
				|| ! in_array( $style, array( 'normal', 'italic' ), true )
				|| ! isset( $formats[ $ext ] )
				|| ( '' !== $range && ! preg_match( '/^U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?(?:, ?U\+[0-9A-Fa-f?]{1,6}(?:-[0-9A-Fa-f]{1,6})?){0,200}$/', $range ) )
			) {
				continue;
			}
			$css .= '@font-face{font-family:"' . $family . '";src:url("' . $src . '") format("' . $formats[ $ext ] . '");font-weight:' . $weight . ';font-style:' . $style . ';font-display:swap;' . ( '' === $range ? '' : 'unicode-range:' . $range . ';' ) . '}';
		}
		return $css;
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
			if ( in_array( $category, self::RESERVED, true ) || ! self::valid_key( $category ) || ! is_array( $values ) ) {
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
