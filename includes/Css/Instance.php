<?php
/**
 * Collects per-block instance CSS during render and prints it once.
 *
 * @package MightyPress
 */

namespace MightyPress\Css;

/**
 * All instance CSS goes into one inline style attached to a src-less handle.
 * Block themes render before wp_head, so it lands in <head>; classic themes
 * render after, so WordPress prints it with the late (footer) styles.
 */
final class Instance {

	public const HANDLE = 'mighty-press-instance';

	/**
	 * CSS already added, keyed by hash, so a block rendered twice adds once.
	 *
	 * @var array<string, true>
	 */
	private static array $seen = array();

	/**
	 * Register hooks.
	 */
	public static function register(): void {
		// Handle registration happens lazily in add().
	}

	/**
	 * Queue CSS for output.
	 *
	 * @param string $css CSS (already generated and sanitized).
	 */
	public static function add( string $css ): void {
		if ( '' === $css ) {
			return;
		}
		$key = md5( $css );
		if ( isset( self::$seen[ $key ] ) ) {
			return;
		}
		self::$seen[ $key ] = true;

		if ( ! wp_style_is( self::HANDLE, 'registered' ) ) {
			wp_register_style( self::HANDLE, false, array(), MIGHTY_PRESS_VERSION );
		}
		wp_add_inline_style( self::HANDLE, $css );
		wp_enqueue_style( self::HANDLE );
	}
}
