<?php
/**
 * Self-hosted Google Fonts (standard 4.7): download a family's woff2 files
 * once, on save, into uploads/mighty-press/fonts. Visitors never contact
 * Google.
 *
 * @package MightyPress
 */

namespace MightyPress\Tokens;

defined( 'ABSPATH' ) || exit;

/**
 * Downloads Google Fonts families as local font faces.
 */
final class Google_Fonts {

	/** Subsets offered on the settings page. */
	public const SUBSETS = array( 'latin', 'latin-ext', 'cyrillic', 'cyrillic-ext', 'greek', 'vietnamese' );

	/** Most faces one import may add. */
	private const MAX_FACES = 40;

	/**
	 * The css2 API URL for a family, weights and italics.
	 *
	 * @param string $family  Family name, e.g. "Inter".
	 * @param string $weights "400,700", "400" or a variable range "100..900".
	 * @param bool   $italic  Also the italic styles.
	 * @return string|null Null when the input is invalid.
	 */
	public static function css_url( string $family, string $weights, bool $italic ): ?string {
		$family  = trim( $family );
		$weights = preg_replace( '/\s+/', '', $weights );
		if ( ! preg_match( '/^[A-Za-z0-9][A-Za-z0-9 ]{0,63}$/', $family ) ) {
			return null;
		}
		if ( preg_match( '/^([1-9]00)\.\.([1-9]00)$/', $weights, $m ) && (int) $m[1] < (int) $m[2] ) {
			$list = array( $m[1] . '..' . $m[2] );
		} elseif ( preg_match( '/^[1-9]00(?:[,;][1-9]00){0,8}$/', $weights ) ) {
			$list = array_unique( preg_split( '/[,;]/', $weights ) );
			sort( $list, SORT_NUMERIC );
		} else {
			return null;
		}
		$axis = $italic ? 'ital,wght@' : 'wght@';
		$sets = array();
		foreach ( $italic ? array( 0, 1 ) : array( null ) as $ital ) {
			foreach ( $list as $weight ) {
				$sets[] = ( null === $ital ? '' : $ital . ',' ) . $weight;
			}
		}
		return 'https://fonts.googleapis.com/css2?family=' . rawurlencode( $family ) . ':' . $axis . implode( ';', $sets ) . '&display=swap';
	}

	/**
	 * Parse the css2 response into faces: subset, style, weight, url, range.
	 *
	 * @param string $css Stylesheet from fonts.googleapis.com.
	 * @return array<int, array{subset: string, style: string, weight: string, url: string, unicodeRange: string}>
	 */
	public static function parse( string $css ): array {
		$faces = array();
		preg_match_all( '#/\*\s*([a-z0-9-]+)\s*\*/\s*@font-face\s*\{([^}]*)\}#', $css, $blocks, PREG_SET_ORDER );
		foreach ( $blocks as $block ) {
			$body = $block[2];
			if (
				preg_match( '/font-style:\s*(normal|italic)/', $body, $style )
				&& preg_match( '/font-weight:\s*([1-9]00(?: [1-9]00)?)/', $body, $weight )
				&& preg_match( '#src:\s*url\((https://fonts\.gstatic\.com/[A-Za-z0-9/._-]+\.woff2)\)#', $body, $url )
			) {
				preg_match( '/unicode-range:\s*([^;]+);/', $body, $range );
				$faces[] = array(
					'subset'       => $block[1],
					'style'        => $style[1],
					'weight'       => $weight[1],
					'url'          => $url[1],
					'unicodeRange' => trim( $range[1] ?? '' ),
				);
			}
		}
		return self::merge( $faces );
	}

	/**
	 * Merge faces that share one file (variable fonts) into a weight range.
	 *
	 * @param array $faces Parsed faces.
	 */
	private static function merge( array $faces ): array {
		$out = array();
		foreach ( $faces as $face ) {
			$key = $face['url'] . '|' . $face['style'];
			if ( ! isset( $out[ $key ] ) ) {
				$out[ $key ] = $face;
				continue;
			}
			$weights               = array_map( 'intval', array_merge( explode( ' ', $out[ $key ]['weight'] ), explode( ' ', $face['weight'] ) ) );
			$out[ $key ]['weight'] = min( $weights ) . ' ' . max( $weights );
		}
		return array_values( $out );
	}

	/**
	 * Download a family and return its local faces (not yet saved).
	 *
	 * @param string   $family  Family name.
	 * @param string   $weights Weights (see css_url()).
	 * @param bool     $italic  Include italics.
	 * @param string[] $subsets Subsets to keep.
	 * @return array|\WP_Error Faces ready for the fonts option.
	 */
	public static function import( string $family, string $weights, bool $italic, array $subsets ) {
		$url     = self::css_url( $family, $weights, $italic );
		$subsets = array_values( array_intersect( $subsets, self::SUBSETS ) );
		if ( null === $url || ! $subsets ) {
			return new \WP_Error( 'mighty_press_font_input', __( 'Check the family name and weights.', 'mighty-press' ) );
		}
		// A current browser user agent, so the API answers with woff2 files.
		$response = wp_remote_get(
			$url,
			array(
				'timeout'    => 15,
				'user-agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
			)
		);
		if ( is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response ) ) {
			return new \WP_Error( 'mighty_press_font_fetch', __( 'Google Fonts did not find that family, or could not be reached.', 'mighty-press' ) );
		}
		$faces = array_values(
			array_filter(
				self::parse( (string) wp_remote_retrieve_body( $response ) ),
				static fn( array $face ): bool => in_array( $face['subset'], $subsets, true )
			)
		);
		if ( ! $faces || count( $faces ) > self::MAX_FACES ) {
			return new \WP_Error( 'mighty_press_font_none', __( 'No font files matched. Try other subsets or fewer weights.', 'mighty-press' ) );
		}

		$uploads = wp_upload_dir();
		$dir     = trailingslashit( $uploads['basedir'] ) . 'mighty-press/fonts';
		if ( ! empty( $uploads['error'] ) || ! wp_mkdir_p( $dir ) ) {
			return new \WP_Error( 'mighty_press_font_dir', __( 'The uploads folder is not writable.', 'mighty-press' ) );
		}
		$slug = sanitize_title( $family );
		$out  = array();
		foreach ( $faces as $face ) {
			$file     = wp_unique_filename( $dir, $slug . '-' . str_replace( ' ', '-', $face['weight'] ) . '-' . $face['style'] . '-' . $face['subset'] . '.woff2' );
			$download = wp_remote_get(
				$face['url'],
				array(
					'timeout'  => 20,
					'stream'   => true,
					'filename' => $dir . '/' . $file,
				)
			);
			$path     = $dir . '/' . $file;
			$head     = is_file( $path ) ? (string) file_get_contents( $path, false, null, 0, 4 ) : ''; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
			if ( is_wp_error( $download ) || 200 !== wp_remote_retrieve_response_code( $download ) || 'wOF2' !== $head ) {
				foreach ( $out as $done ) {
					wp_delete_file( $dir . '/' . $done['file'] );
				}
				if ( is_file( $path ) ) {
					wp_delete_file( $path );
				}
				return new \WP_Error( 'mighty_press_font_download', __( 'A font file could not be downloaded. Nothing was added.', 'mighty-press' ) );
			}
			$out[] = array(
				'family'       => trim( $family ),
				'src'          => trailingslashit( $uploads['baseurl'] ) . 'mighty-press/fonts/' . rawurlencode( $file ),
				'weight'       => $face['weight'],
				'style'        => $face['style'],
				'unicodeRange' => $face['unicodeRange'],
				'id'           => wp_generate_uuid4(),
				'file'         => $file,
				'source'       => 'google',
			);
		}
		return $out;
	}
}
