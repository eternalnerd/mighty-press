<?php
/**
 * Token storage: base tokens, site overrides, compiled stylesheet.
 *
 * @package MightyPress
 */

namespace MightyPress\Tokens;

/**
 * Loads base tokens, stores site overrides, writes the compiled CSS file.
 */
final class Store {

	public const OPTION = 'mighty_press_token_overrides';

	/**
	 * Cached base tokens.
	 *
	 * @var array|null
	 */
	private static ?array $base = null;

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		// Nothing to hook yet; kept for symmetry and future migrations.
	}

	/**
	 * Base tokens shipped with the plugin.
	 */
	public static function base(): array {
		if ( null === self::$base ) {
			$json       = file_get_contents( MIGHTY_PRESS_DIR . 'tokens/base.json' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local file.
			$data       = json_decode( (string) $json, true );
			self::$base = is_array( $data ) ? $data : array();
			unset( self::$base['$comment'] );
		}
		return self::$base;
	}

	/**
	 * This site's overrides (partial tree).
	 */
	public static function overrides(): array {
		$value = get_option( self::OPTION, array() );
		return is_array( $value ) ? $value : array();
	}

	/**
	 * Base merged with this site's overrides.
	 */
	public static function resolved(): array {
		return Compiler::merge( self::base(), self::overrides() );
	}

	/**
	 * Save overrides, keeping only keys that differ from base.
	 *
	 * @param array $overrides Untrusted partial tree.
	 */
	public static function save_overrides( array $overrides ): void {
		$clean = self::diff( Compiler::clean( $overrides ), self::base() );
		update_option( self::OPTION, $clean, true );
	}

	/**
	 * Recursive "what is different from base".
	 *
	 * @param array $values Values.
	 * @param array $base   Base.
	 */
	public static function diff( array $values, array $base ): array {
		$out = array();
		foreach ( $values as $key => $value ) {
			if ( is_array( $value ) ) {
				$sub = self::diff( $value, is_array( $base[ $key ] ?? null ) ? $base[ $key ] : array() );
				if ( $sub ) {
					$out[ $key ] = $sub;
				}
			} elseif ( ! array_key_exists( $key, $base ) || (string) $base[ $key ] !== (string) $value ) {
				$out[ $key ] = $value;
			}
		}
		return $out;
	}

	/**
	 * Compiled CSS for the resolved tokens.
	 */
	public static function css(): string {
		return Compiler::to_css( self::resolved() );
	}

	/**
	 * Stylesheet location. Writes `uploads/mighty-press/tokens-{hash}.css` on first
	 * use; falls back to inline CSS when uploads isn't writable.
	 *
	 * @return array{url?: string, version: string, inline?: string}
	 */
	public static function stylesheet(): array {
		$css     = self::css();
		$version = substr( md5( MIGHTY_PRESS_VERSION . $css ), 0, 10 );
		$uploads = wp_upload_dir( null, false );

		if ( empty( $uploads['error'] ) ) {
			$dir  = trailingslashit( $uploads['basedir'] ) . 'mighty-press';
			$file = $dir . '/tokens-' . $version . '.css';
			if ( is_readable( $file ) || self::write( $dir, $file, $css ) ) {
				return array(
					'url'     => trailingslashit( $uploads['baseurl'] ) . 'mighty-press/tokens-' . $version . '.css',
					'version' => $version,
				);
			}
		}

		return array(
			'inline'  => $css,
			'version' => $version,
		);
	}

	/**
	 * Write the CSS file and remove older ones.
	 *
	 * @param string $dir  Directory.
	 * @param string $file File path.
	 * @param string $css  Contents.
	 */
	private static function write( string $dir, string $file, string $css ): bool {
		if ( ! wp_mkdir_p( $dir ) ) {
			return false;
		}
		foreach ( (array) glob( $dir . '/tokens-*.css' ) as $old ) {
			wp_delete_file( $old );
		}
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Writing a generated asset to uploads; WP_Filesystem may need credentials on the front end.
		return false !== file_put_contents( $file, $css );
	}
}
